"""No network, no filenames or message text in the output model."""
import calendar
import datetime as dt
import hashlib
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

from metrics import Ledger, model_name, validate
from sources import Reader, SOURCES, platform_data


CODING = {"codex", "agy", "kimi", "claude", "cursor", "deepseek", "copilot", "gemini", "opencode"}
TOPICS = [
    ("视频创作", r"逐字稿|口播|分镜|录屏|短视频|视频|剪辑|剪映|封面|字幕|配音|配乐|转场|播客|音频|脚本创作|remotion|ffmpeg|podcast|youtube|bilibili|premiere|davinci|video|subtitle|footage|thumbnail"),
    ("学习备考", r"复习|试卷|课件|讲义|考试|考前|刷题|错题|作业|课程|笔记本上|考试题|样卷|教材|题目|知识点|cheat.?sheet|lecture\b|exam\b|homework|quiz|course|syllabus|study|flashcard"),
    ("界面设计", r"前端|配色|视觉|交互|动效|原型|网页|布局|界面|排版|字体|像素|图标|样式|响应式|暗色模式|组件|弹窗|卡片|海报|figma|\bUI\b|\bUX\b|css\b|html\b|react\b|vue\b|tailwind|dashboard|design|layout|wireframe|prototype"),
    ("编程调试", r"写代码|代码|报错|编译|后端|修复|接口|部署|脚本|重构|函数|依赖|环境|容器|单测|测试|算法|数据结构|\bapi\b|\bbug\b|\bgit\b|\bpython\b|终端|调试|debug|refactor|error|docker|linux|shell|bash|typescript|javascript|rust\b|golang|swift|xcode|code|deploy|script"),
    ("数据分析", r"分析数据|数据集|统计|图表|表格|透视表|清洗|可视化|看板|指标|数据库|回归|聚类|漏斗|相关性|概率|机器学习|特征|excel|xlsx|\bsql\b|\bcsv\b|pandas|numpy|matplotlib|jupyter|dataset|chart|analytics|metrics|regression|clustering|spreadsheet"),
    ("产品与增长", r"需求文档|产品经理|竞品|用户反馈|用户访谈|需求评审|商业模式|定价|获客|留存|复购|涨粉|运营|投放|选题|用户画像|转化率|增长策略|路线图|埋点|\bseo\b|\bprd\b|roadmap|growth|retention|funnel|pricing|competitor|product"),
    ("智能体", r"智能体|大模型|微调|上下文|提示词|记忆库|共享记忆|知识库|向量|检索|工作流|多智能体|工具调用|沙箱|评测|自动化|agents?\b|skills?\b|harness|\bmcp\b|prompt|llm\b|rag\b|embedding|fine.?tun|workflow|automation|subagent"),
    ("写作表达", r"改稿|稿子|润色|公众号|推文|文案|博客|文章|小说|写作|改写|长文|翻译|标题|大纲|开场白|演讲稿|周报|复盘|总结|书评|影评|小红书|知乎|draft|rewrite|polish|copywriting|essay|blog|article|translate|summary"),
    ("语言学习", r"西班牙语|西语|英语口语|学英语|日语|法语|德语|韩语|跟读|shadowing|词汇|背单词|单词|语法|听力|口语|发音|例句|外语|雅思|托福|spanish|english|japanese|grammar|vocabulary|pronunciation|speaking"),
    ("游戏制作", r"游戏|闯关|跑酷|通关|关卡|小游戏|贪吃蛇|消消乐|玩法|数值|剧情|角色|unity|godot|unreal|pygame|gameplay|level design|\bgame\b"),
    ("办公整理", r"文件夹|下载目录|整理文件|归档|会议纪要|简历|求职|面试|幻灯片|演示文稿|\bpptx?\b|\bpdf\b|\bdocx?\b|日程|待办|清单|报销|合同|审批|邮件|resume|calendar|meeting|todo|email"),
    ("研究阅读", r"论文|研究报告|调研|文献|阅读材料|白皮书|研报|文献综述|实验|假设|精读|学术|arxiv|paper\b|research|thesis|literature|citation|preprint|benchmark|whitepaper"),
    ("生活规划", r"旅行|攻略|行程|食谱|做菜|菜谱|健身|跑步|减脂|睡眠|预算|理财|购物|租房|装修|电影|音乐|读书|书单|travel|itinerary|recipe|workout|budget|fitness"),
]
PATTERNS = [(title, re.compile(expr, re.I)) for title, expr in TOPICS]
PHRASES = ["继续", "没懂", "好的", "可以", "好", "不对", "再来", "然后呢", "为什么", "开始",
           "试试", "确认", "再试一次", "对的", "直接做", "重试", "可以的", "嗯", "ok", "yes", "go", "continue"]
SAYINGS = ["帮我", "我觉得", "能不能", "你觉得", "你看看", "看一下", "为什么", "直接", "怎么", "不要", "能否", "试一下", "我想要"]
EDGE_PUNCT = re.compile(r"^[\s，。,.！？!?、~～:：…\"'「」『』()（）]+|[\s，。,.！？!?、~～:：…\"'「」『』()（）]+$")
PHRASE_JUNK = re.compile(r"[/\\@#<>{}\[\]`$|=:*]|(?:https?|file):|(?:sk-|ghp_|eyJ)[a-z0-9_-]{6,}", re.I)


def extract_phrase(text):
    """Extract a short standalone catchphrase without limiting to a fixed word list."""
    if not text or "\n" in text or len(text) > 28:
        return ""
    raw = text.strip()
    if not raw or raw[0] in "/\\@#-$":
        return ""
    if PHRASE_JUNK.search(raw):
        return ""
    norm = re.sub(r"\s+", " ", EDGE_PUNCT.sub("", raw)).strip().lower()
    if not norm or norm.isdigit():
        return ""
    if not re.search(r"[a-z\u3400-\u9fff]", norm):
        return ""
    if norm.isascii() and len(norm) < 2:
        return ""
    width = sum(1.0 if ord(c) > 255 else 0.59 for c in norm)
    return norm if width <= 8.5 else ""


def fmt_date(value):
    return value.strftime("%Y-%m-%d")


def best_run(dates):
    longest = current = 0
    previous = start = finish = None
    for day in dates:
        current = current + 1 if previous and (day - previous).days == 1 else 1
        if current > longest:
            longest = current
            start = day - dt.timedelta(days=current-1)
            finish = day
        previous = day
    return dict(days=longest, start=fmt_date(start), end=fmt_date(finish))


def archetypes(stats):
    count, days = stats["count"], stats["days"]
    if count < 20 or days < 3:
        return [dict(id="debut", label="初登台的乐手", reason=f"{days} 天，{count} 条输入。这盘磁带刚开始转。")]
    agents = list(stats["agents"].values())
    multidays, projects, linked, rooms = (stats["multiDays"], stats["projects"], stats["linked"], stats["rooms"])
    candidates = []

    def add(identity, name, evidence, score):
        candidates.append((score, dict(id=identity, label=name, reason=evidence)))

    if multidays >= 10 and multidays / days >= .30:
        add("band", "多轨指挥家", f"{days} 个活跃日里，有 {multidays} 天用过不止一个 Agent。",
            multidays / days / .30)
    first = agents[0]
    if len(agents) >= 2 and days >= 30 and first["count"]/count >= .85:
        add("duo", "专属拍档", f'{first["name"]} 收到了你 {round(100*first["count"]/count)}% 的输入。',
            first["count"]/count/.85)
    if linked and linked >= .4*stats["coding"]:
        if (stats["favoriteDays"] >= 20 and stats["favoriteSpan"] >= 60
                and stats["favoriteCount"]/linked >= .20):
            add("loop", "项目长跑者", f'相隔 {stats["favoriteSpan"]} 天，你还在同一个项目目录里发消息。',
                stats["favoriteCount"]/linked/.20)
        if projects >= 12 and stats["newProjects"]/projects >= .60:
            add("scout", "灵感采样师", f'在 {projects} 个项目目录里，{stats["newProjects"]} 个只留下了一天的记录。',
                stats["newProjects"]/projects/.60)
    if stats["longSessions"] >= 5 and stats["longTurns"]/count >= .60:
        add("deep", "对话雕刻师", f'{round(100*stats["longTurns"]/count)}% 的输入来自至少有 10 条输入的长对话。',
            stats["longTurns"]/count/.60)
    if rooms >= 20 and stats["shortSessions"]/rooms >= .60:
        add("solo", "即兴行动派", f'{rooms} 段对话里，{stats["shortSessions"]} 段只发了一两条消息。',
            stats["shortSessions"]/rooms/.60)
    if not candidates:
        add("free", "自由混音师", f"你在 {days} 天里，留下了 {rooms} 段对话。", 1)
    return [value for _, value in sorted(candidates, key=lambda item: -item[0])]


def session_flags(events):
    prefixes = defaultdict(set)
    moments = defaultdict(list)
    for moment, key, room, labels, marker, phrase, sayings, detail, length in events:
        if key not in CODING:
            continue
        if marker:
            prefixes[key, moment.date(), marker].add((key, room))
        moments[key, moment.replace(second=0, microsecond=0)].append((key, room))
    flagged = set()
    for rooms in prefixes.values():
        if len(rooms) >= 8:
            flagged.update(rooms)
    for rooms in moments.values():
        if len(set(rooms)) >= 6:
            flagged.update(rooms)
    return flagged


class Album:
    def __init__(self, year, stop, timezone=None):
        self.year = year
        self.stop = stop
        self.timezone = timezone
        self.events = []
        self.seen = set()
        self.ledger = Ledger(timezone)
        self.labels = {}
        self.latest = {}
        self.start = dt.datetime(year, 1, 1, tzinfo=timezone).timestamp()
        self.end = dt.datetime(year+1, 1, 1, tzinfo=timezone).timestamp()

    def inside(self, epoch):
        return self.start <= epoch < self.end and epoch <= self.stop

    def message(self, key, room, epoch, text):
        if not self.inside(epoch):
            return "outside"
        moment = dt.datetime.fromtimestamp(epoch, self.timezone)
        digest = hashlib.blake2s(text.encode("utf8", errors="replace"), digest_size=16).digest()
        marker = (key, round(epoch, 3), digest)
        if marker in self.seen:
            return "duplicate"
        self.seen.add(marker)
        clean = re.sub(r"[\x60]{3}.*?[\x60]{3}|https?://\S+|(?:/Users/|/home/)\S+", " ", text, flags=re.S)[:480]
        clean = re.sub(r"(?s)<(?:meta|system|context)>.*?</(?:meta|system|context)>", " ", clean).strip()
        labels = tuple(label for label, pattern in PATTERNS if pattern.search(clean))
        phrase = extract_phrase(text)
        sayings = tuple(saying for saying in SAYINGS if len(text) < 300 and saying in text)
        marker = hashlib.blake2s(text[:40].encode("utf8", errors="replace"), digest_size=12).digest() if len(text) >= 80 else None
        detail = next((word for word in ("封面","剪辑","逐字稿","视频","论文","考试","课件","界面","排版","调试","统计","翻译") if word in clean), "")
        self.events.append((moment, key, room, labels, marker, phrase, sayings, detail, len(text)))
        self.latest[key, room] = id(self.events[-1])
        return None

    def label(self, key, room, model, epoch):
        label = model_name(model)
        if label and self.inside(epoch) and (key,room) in self.latest:
            self.labels.setdefault(self.latest[key,room], label)

    def usage(self, key, room, epoch, incoming, outgoing, cache, identity=None, end=None, model=None):
        if not self.inside(epoch) or (end is not None and not self.inside(end)):
            return
        self.ledger.record((key,room), epoch, (incoming, outgoing, cache), identity, model)

    def generate(self, name, workspace, audit, include_batches=False):
        if not self.events:
            return None
        self.events.sort(key=lambda item: item[0])
        flagged = set() if include_batches else session_flags(self.events)
        excluded = Counter(key for moment, key, room, *_ in self.events if (key, room) in flagged)
        entries = [event for event in self.events if event[1:3] not in flagged]
        if not entries:
            return None
        topics_by_date = defaultdict(list)
        phrases, common = Counter(), Counter()
        phrase_sources = defaultdict(Counter)
        agent_months = defaultdict(lambda: [0]*12)
        dates = Counter()
        hours = [0] * 24
        months = [0] * 12
        agents = Counter()
        agent_dates = defaultdict(set)
        rooms = Counter()
        work = defaultdict(Counter)
        daily_agents = defaultdict(Counter)
        daily_topics = defaultdict(Counter)
        night_dates = set()
        coding = []
        associated={key for key,room in workspace}
        hourly = defaultdict(Counter)
        for moment, key, room, topics, marker, phrase, sayings, detail, length in entries:
            day = moment.date()
            for label in topics:
                topics_by_date[label].append(day)
            if phrase:
                phrases[phrase] += 1
                phrase_sources[phrase][key] += 1
            common.update(sayings)
            agent_months[key][moment.month-1] += 1
            dates[day] += 1
            hours[moment.hour] += 1
            months[moment.month-1] += 1
            agents[key] += 1
            agent_dates[key].add(day)
            rooms[key, room] += 1
            daily_agents[day][key] += 1
            daily_topics[day].update(topics)
            hourly[day][moment.hour] += 1
            if moment.hour < 4:
                night_dates.add(day)
            if key in CODING or key in associated:
                coding.append((moment, key, room, topics, detail))
                folder = workspace.get((key, room))
                if folder:
                    work[unicodedata.normalize("NFC", folder)][day] += 1
        start, last = min(dates), max(dates)
        full = sorted(dates)
        peak = max(full, key=lambda day: dates[day])
        duet = max(full, key=lambda day: (len(daily_agents[day]), dates[day]))
        multi = sum(len(value) > 1 for value in daily_agents.values())
        project_rows = sorted(work.values(), key=lambda value: (-len(value), -sum(value.values())))
        counts = [sum(line.values()) for line in project_rows]
        count = len(entries)
        long = [number for number in rooms.values() if number >= 10]
        year_days = 366 if calendar.isleap(self.year) else 365
        day_values = [0]*year_days
        for day, value in dates.items():
            day_values[day.timetuple().tm_yday - 1] = value
        body = dict(
            year=self.year, name=name, first=fmt_date(start), last=fmt_date(last),
            asOf=dt.datetime.fromtimestamp(min(self.end-1, self.stop), self.timezone).strftime("%Y-%m-%d %H:%M"),
            firstAgent=entries[0][1], count=count, days=len(dates), rooms=len(rooms),
            excluded=dict(excluded), excludedRooms=len(flagged), includeBatches=include_batches,
            shortSessions=sum(number <= 2 for number in rooms.values()),
            hours=hours, months=months, calendar=day_values, streak=best_run(full),
            peak=dict(date=fmt_date(peak), count=dates[peak], agents=dict(daily_agents[peak].most_common()),
                      hours=[hourly[peak][idx] for idx in range(24)], topics=dict(daily_topics[peak].most_common(2))),
            duet=dict(date=fmt_date(duet), count=dates[duet], agents=dict(daily_agents[duet].most_common())),
            multiDays=multi, nightDays=len(night_dates), nightCount=sum(hours[:4]), coding=len(coding),
            projects=len(work), returned=sum(len(value) >= 2 for value in project_rows),
            repeatProjects=sum(len(value) >= 5 for value in project_rows),
            repeatTurns=sum(sum(value.values()) for value in project_rows if len(value) >= 5),
            newProjects=sum(len(value) == 1 for value in project_rows), linked=sum(counts),
            favoriteDays=len(project_rows[0]) if work else 0,
            favoriteSpan=(max(project_rows[0])-min(project_rows[0])).days if work else 0,
            favoriteCount=counts[0] if counts else 0,
            workBars=[len(value) for value in project_rows[:32]],
            longSessions=len(long), longTurns=sum(long), longest=max(rooms.values()),
            phrases=dict((label, n) for label, n in phrases.most_common(6) if n >= 2), sayings=dict(common.most_common(6)),
            phraseAgents={label:dict(phrase_sources[label]) for label, n in phrases.most_common(6) if n >= 2},
            audit=audit, sourceNames={key:SOURCES[key] for key in audit if key in SOURCES},
        )
        if entries:
            latest = max(entries, key=lambda item: ((item[0].hour - 4) % 24, item[0].minute,
                                                  item[0].second, item[0].date()))
            moment, key, room, labels, _, _, _, detail, _ = latest
            body["late"] = dict(date=fmt_date(moment.date()), time=moment.strftime("%H:%M"),
                                key=key, topic=detail or (labels[0] if labels else None),
                                nights=len(night_dates))
        meters, extra = self.ledger.summarize(entries, self.labels, rooms)
        body.update(extra)
        tokens = Counter()
        measured = 0
        sources = {}
        for key, amount in agents.most_common():
            sessions = [sid for sid in rooms if sid[0] == key]
            observed = [meters[sid] for sid in sessions if sid in meters]
            measured += len(observed)
            dates_set = agent_dates[key]
            values = {label:sum(row[label] for row in observed)
                      for label in ("input", "output", "cached")}
            tokens.update(values)
            sources[key] = dict(name=SOURCES[key], count=amount, days=len(dates_set), rooms=len(sessions),
                                first=fmt_date(min(dates_set)), last=fmt_date(max(dates_set)),
                                months=agent_months[key], measured=len(observed), **values)
        body["agents"] = sources
        body["tokens"] = dict(**tokens, total=tokens["input"]+tokens["output"], measured=measured)
        ranked = sorted(topics_by_date, key=lambda label: -len(topics_by_date[label]))
        body["topics"] = {
            label:dict(count=len(topics_by_date[label]), days=len(set(topics_by_date[label])),
                       first=fmt_date(min(topics_by_date[label])), last=fmt_date(max(topics_by_date[label])),
                       months=[sum(day.month == month for day in topics_by_date[label]) for month in range(1, 13)])
            for label in ranked if len(topics_by_date[label]) >= 2
        }
        body["personas"] = archetypes(body)
        validate(body)
        return body


def collect(name, year, until, select=None, imported=None, progress=None, home=None, timezone=None, include_batches=False):
    home = Path.home() if home is None else Path(home)
    album = Album(year, until, timezone)
    reader = Reader(home, album.message, imported=imported, appdata=platform_data(home),
                    metering=album.usage, modeling=album.label, since=album.start - 172800)
    audit = reader.run(select=select, progress=progress)
    return album.generate(name, reader.workspace, audit, include_batches), audit
