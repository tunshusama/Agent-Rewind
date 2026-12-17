"""Compile a verified fact sheet and a small editorial overlay into an offline report."""
import base64
import datetime as dt
import hashlib
import html
import json
import re
from pathlib import Path

ASSETS = Path(__file__).parent / "assets"
THEMES = ("signal", "afterdark", "citrus")
GUIDES = {
    "band": ("signal", "duet", "band", "phones"),
    "duo": ("afterdark", "long", "band", "vinyl"),
    "loop": ("citrus", "long", "projects", "tape"),
    "deep": ("afterdark", "long", "phrase", "phones"),
    "scout": ("citrus", "peak", "topics", "vinyl"),
    "solo": ("signal", "long", "rhythm", "tape"),
    "free": ("citrus", "peak", "rhythm", "vinyl"),
    "debut": ("signal", "peak", "first", "tape"),
}
SHAPES = ("tape", "phones", "vinyl")
TAG = re.compile(r"\{([a-zA-Z]+)\}")


def digest(facts):
    blob = json.dumps(facts, sort_keys=True, ensure_ascii=False).encode()
    return hashlib.sha256(blob).hexdigest()[:16]


def day(value):
    parsed = dt.date.fromisoformat(value)
    return f"{parsed.month} 月 {parsed.day} 日"


def context(facts, work=None, focus=None):
    agents = facts["agents"]
    top = next(iter(agents.values()))
    persona = facts["personas"][0]
    theme, special, lead, hero = GUIDES[persona["id"]]
    if special=="long" and facts["longest"]<3:
        special="peak"
    order = ["first", "rhythm", "band", special, "projects", "tokens", "topics", "night", "phrase"]
    if persona["id"] == "debut":
        order = ["first", "band", "tokens", "topics", "phrase"]
    variants = {
        "projects": facts["linked"] and facts["linked"] >= .4 * facts["coding"],
        "night": facts.get("late") and (int(facts["late"]["time"][:2])<4 or int(facts["late"]["time"][:2])>=22),
        "long": facts["longest"] >= 3, "tokens": facts["tokens"]["total"] > 0,
        "topics": bool(facts["topics"]), "phrase": any(value >= 3 for value in facts["phrases"].values())
    }
    order = [key for key in order if variants.get(key, True)]
    # Leave the punch line for the last track. A date at noon is not a night story.
    if persona["id"]!="debut":
        for name in ("topics","night","phrase"):
            if name in order:
                order.remove(name)
                order.append(name)
    if work:
        order.insert(max(1, len(order)-1), "work")
    order.insert(order.index("band")+1, "coast")
    if "tokens" in order and facts.get("tokenMonths"):
        order.insert(order.index("tokens")+1, "tides")
    order.append("agentstar")
    if any(m["count"] for m in facts.get("models", [])):
        order.append("modelstar")
    names = [agents[key]["name"] for key in facts["duet"]["agents"]]
    refs = dict(name=facts["name"], year=facts["year"], first=day(facts["first"]),
                firstAgent=agents[facts["firstAgent"]]["name"], total=facts["count"], days=facts["days"],
                sources=len(agents), primary=top["name"], primaryDays=top["days"], multi=facts["multiDays"],
                rooms=facts["rooms"], streak=facts["streak"]["days"], projects=facts["projects"],
                returned=facts["returned"], single=facts["newProjects"], favorite=facts["favoriteDays"],
                duet=day(facts["duet"]["date"]), members="、".join(names), duetCount=len(names), duetInputs=facts["duet"]["count"],
                longest=facts["longest"], peak=day(facts["peak"]["date"]), peakCount=facts["peak"]["count"],
                persona=persona["label"], tokens=f'{facts["tokens"]["total"]:,}', measured=facts["tokens"]["measured"])
    if facts.get("late"):
        late = facts["late"]
        refs.update(lateDate=day(late["date"]), lateTime=late["time"], lateAgent=agents[late["key"]]["name"])
        if late.get("topic"):
            refs["lateTopic"] = late["topic"]
    if "phrase" in order:
        phrase, times = next(iter(facts["phrases"].items()))
        refs.update(phrase=phrase, times=times)
    if focus and focus not in facts["topics"]:
        raise ValueError("focus 必须来自 topics 的统计结果")
    if facts["topics"]:
        # Choose the largest change between halves. Never assume a particular person's interests.
        def change(label):
            series = facts["topics"][label]["months"]
            return abs(sum(series[6:]) - sum(series[:6])), sum(series)
        selected = focus or max(facts["topics"], key=change)
        info = facts["topics"][selected]
        refs.update(topic=selected, topicCount=info["count"], topicDays=info["days"],
                    topicFirst=sum(info["months"][:6]),topicSecond=sum(info["months"][6:]))
    if work:
        refs["work"] = work
    return dict(id=digest(facts), theme=theme, hero=hero, tracks=order, topics=list(facts["topics"]),
                refs=refs, lines={}, alias=persona["label"])


def clean(value, limit, label):
    if (not isinstance(value, str) or not value.strip() or len(value) > limit
            or re.search(r"[\x00-\x1f<>]|(?:https?|file):|(?:/Users/|/home/|[A-Za-z]:\\)|"
                         r"[\w.+-]+@[\w.-]+\.|(?:sk-|ghp_|eyJ)[a-zA-Z0-9_-]{8,}", value, re.I)):
        raise ValueError(f"{label} 需要 1–{limit} 字纯文本，不可含链接、路径或敏感标识")
    return value.strip()


def compile_overlay(facts, story=None, work=None, theme=None):
    base = context(facts, clean(work, 26, "作品名") if work else None,
                   story.get("focus") if isinstance(story,dict) else None)
    if story is None:
        story = {"id":base["id"]}
    if not isinstance(story, dict) or story.get("id") != base["id"]:
        raise ValueError("文案与统计快照不匹配。请用该快照的 id 重新撰写。")
    if set(story) - {"id", "theme", "hero", "tracks", "lines", "alias","focus"}:
        raise ValueError("只允许 id、theme、hero、tracks、lines、alias、focus，禁止改写事实")
    base["theme"] = theme or story.get("theme", base["theme"])
    base["hero"] = story.get("hero", base["hero"])
    if base["theme"] not in THEMES or base["hero"] not in SHAPES:
        raise ValueError("未知主题或主视觉")
    if "tracks" in story:
        proposed = story["tracks"]
        if (not isinstance(proposed, list) or not all(isinstance(item,str) for item in proposed)
                or sorted(proposed) != sorted(base["tracks"])):
            raise ValueError("tracks 只能调整已有章节的顺序，不得增删事实页")
        base["tracks"] = proposed
    if "alias" in story:
        alias = clean(story["alias"], 10, "称号")
        if re.search(r"[\d{}%]", alias):
            raise ValueError("称号不能包含数字或插值")
        base["alias"] = alias
    lines = story.get("lines", {})
    if not isinstance(lines, dict) or set(lines) - set(base["tracks"]) - {"cover", "end"}:
        raise ValueError("文案中存在报告不包含的章节")
    for key, line in lines.items():
        if not isinstance(line, str):
            raise ValueError("章节文案必须为字符串")
        literals = TAG.sub("", line)
        if re.search(r"[\d%％{}]|(?:GPT|codex|kimi|cursor|claude|antigravity|deepseek|hermes|openclaw|copilot|opencode|gemini)\b", literals, re.I):
            raise ValueError(f"{key} 的数字、工具名必须用 refs 中的占位符")
        if any(field not in base["refs"] for field in TAG.findall(line)):
            raise ValueError(f"{key} 引用了不存在的统计字段")
        if key == "phrase" and "{phrase}" in line:
            raise ValueError("竞猜揭晓前不要包含答案")
        rendered = TAG.sub(lambda match: str(base["refs"][match.group(1)]), line)
        if key != "cover":
            base["lines"][key] = clean(rendered, 68, key)
    return base


def pack(facts):
    return {"format": "rewind-v1", "id": digest(facts), "facts":facts}


def unpack(bundle):
    if bundle.get("format") != "rewind-v1" or bundle.get("id") != digest(bundle.get("facts")):
        raise ValueError("快照校验失败，请重新 scan；请勿编辑 facts")
    return bundle["facts"]


def wording(source=None):
    base=json.loads((ASSETS.parent / 'wording.json').read_text(encoding='utf-8'))
    if source is not None:
        if not isinstance(source,dict) or set(source)-set(base):
            raise ValueError("文案文件只能包含 wording.json 中已有的栏目")
        base.update(source)
    for k,limit in dict(cover=16,first=27,partners=18,topics=16,guess=22,end=27).items():
        base[k]=clean(base.get(k),limit,k)
        if re.search(r"[\d%％{}@/\\]|(?:(?:sk-|ghp_|eyJ)|(?:GPT|codex|kimi|cursor|claude|antigravity|deepseek|hermes|openclaw|copilot|opencode|gemini)\b)",base[k],re.I):
            raise ValueError("可编辑短句请勿写入数字、比例、工具名或路径")
    return base


def render(facts, edit, memories=None, edition=None, copy=None, *, lang="zh"):
    shell = (ASSETS / "index.html").read_text(encoding="utf-8")
    words=wording(copy)
    if edit["refs"].get("phrase") and edit["refs"]["phrase"] in words["guess"]:
        if copy and "guess" in copy:raise ValueError("竞猜环节请不要包含答案")
        words["guess"]="还记得这句话吗？"
    data={"facts":facts, "story":edit, "words":words,"yearArt":json.loads((ASSETS/"edition.json").read_text(encoding="utf-8"))}
    if edition:
        # Keep the first prompt and only the four lines used on the water.
        # The monitor uses summaries, so exporting the source conversations is unnecessary.
        first = edition.get("first")
        quotes = memories or []
        books = [{k: b[k] for k in ("glyph", "tab")} |
                 {"title": b.get("title") or b["tab"], "summary": b.get("summary") or b["insight"]}
                 for b in edition.get("notebooks", [])]
        echoes = []
        if "phrase" in edit["tracks"]:
            if "echoes" in edition:
                for text in edition["echoes"]:
                    q = text.strip()
                    if 2 <= len(q) <= 24 and q != edit["refs"]["phrase"] and q not in echoes:
                        echoes.append(q)
            else:
                for q_row in quotes:
                    for q in re.findall(r"[^。！？!?\n]+[？?]", q_row["excerpt"]):
                        q = q.strip()
                        if 7 <= len(q) <= 17 and q != edit["refs"]["phrase"] and q not in echoes:
                            echoes.append(q)
        feedback=edition.get("feedback")
        if feedback and sum(feedback["totals"].values()):
            if feedback["snapshot"] != edit["id"]:
                raise ValueError("年度反馈与统计快照不一致")
            data["feedback"] = feedback
        if first is not None or books or echoes or "feedback" in data or edition.get("feedbackGroups"):
            data["memories"] = [quotes[first]] if first is not None else []
            data["edition"] = dict(first=0 if first is not None else None, notebooks=books,
                                   echoes=echoes[-4:], synopses=[edition["synopses"][first]] if first is not None else [])
            if edition.get("feedbackGroups"):
                data["edition"]["feedbackGroups"] = edition["feedbackGroups"]
    if facts.get("demo"):
        # No sample quotes in personal reports or demos without memories.
        examples = json.loads((ASSETS / "demo-en.json").read_text(encoding="utf-8"))
        if not (data.get("edition") or data.get("feedback")):
            examples = {k: v for k, v in examples.items() if k in facts["phrases"]}
        data["demoEnglish"] = examples
    payload = json.dumps(data, ensure_ascii=False, separators=(",",":"))
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    # Only pack the artwork used by this report. Facts and editorial validation stay separate.
    art = ["terminal", "pointer", "pin-" + facts["personas"][0]["id"]]
    for chapter, name in {"coast":"alpine", "first":"genesis", "band":"floppy", "night":"lamp",
                          "phrase":"keycap", "duet":"star", "peak":"star", "long":"star"}.items():
        if chapter in edit["tracks"]:
            art.append(name)
    scenes = {key: ASSETS / (key+".webp") for key in art}
    def inline(name):
        return base64.b64encode((ASSETS / name).read_bytes()).decode("ascii")

    def combine(*names):
        return "\n".join((ASSETS / name).read_text(encoding="utf-8") for name in names)

    images = "".join(
        f'<img hidden id="art-{name}" alt="" src="data:image/webp;base64,{base64.b64encode(path.read_bytes()).decode()}">'
        for name, path in scenes.items()
    )
    marks = "".join(
        f'<img hidden id="mark-{key}" alt="" src="data:image/svg+xml;base64,{inline("marks/"+key+".svg")}">'
        for key in ("codex", "agy", "claude", "kimi", "claw", "gemini", "seed", "openai", "cursor", "hermesagent", "deepseek", "lovart", "zai", "ball", "cloud", "grokbot")
    )
    values = {
        "LANG": "en" if lang == "en" else "zh-CN",
        "STYLE": combine("style.css", "scenes.css", "small.css", "motion.css", "memoir.css","atelier.css","wording.css","cinema.css","encore.css","reader.css","desktop.css","bloom.css","digital.css","show.css").replace(
            "__ANTON__", inline("Anton-Regular.woff2")).replace("__FIBRE__", inline("fibre.webp")).replace("__HAN__",inline("RewindHan.woff2")),
        "JS": combine("locale.js", "press.js", "atelier.js", "charts.js", "memoir.js", "motion.js","wording.js","cinema.js","transitions.js","encore.js","seas.js","voyage.js","lighting.js","club.js","finale.js","reader.js","hours.js","audio.js","flowers.js","festival.js","ui.js", "poster.js"),
        "SCORE": inline("return-light.mp3"),
        "ALTERNATE": inline("newer-wave.mp3"),
        "CREDIT": html.escape(combine("MUSIC.txt")),
        "TITLE": html.escape(str(facts["year"])+" "+words["cover"]),
        "MARKLICENSE":html.escape(combine("marks/README.md","marks/LICENSE","../LICENSE")), "ART": images+marks, "DATA":payload, "OFL":html.escape(combine("OFL-Anton.txt","OFL-RewindHan.txt"))
    }
    return re.sub(r"@@([A-Z]+)@@", lambda match: values[match.group(1)], shell)
