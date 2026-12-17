"""RE:WIND • offline Agent year in review. Python 3.9+."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import random
import sys
import time
import webbrowser

from album import Album
from portable import gather
from narrative import Collector
from sources import SOURCES
from story import clean, compile_overlay, context, pack, render, unpack, THEMES


def demo(year, profile, with_memories=False):
    seed = random.Random(100)
    timezone = dt.timezone.utc
    start = dt.datetime(year, 1, 1, tzinfo=timezone)
    album = Album(year, dt.datetime(year+1,1,1,tzinfo=timezone).timestamp()-1, timezone)
    folders, counts = {}, {}
    picker=Collector(album) if with_memories else None
    # Fictional interactions for the opt-in walkthrough. Never read the host in demo mode.
    samples={
        0:"我想做一张会说话的城市地图，走到一条小街，就能听到它的故事。",
        6:"我想把地图做成一个网页，先画三座老桥的位置。",
        14:"哪个界面更容易让第一次来的人找到入口？",
        20:"我好开心，录到的第一段声音是桥底下的雨。",
        34:"我希望能把导览的界面改成一只手也能操作的样子。",
        47:"为什么我一走进巷子，地图上的定位就开始漂移？",
        61:"我有点担心，第一次来的游客找不到院子的入口。",
        72:"我想做一段视频，给大家看看桥下的回声是怎么录的。",
        80:"能不能给地图加个离线开关？这样山里没信号也可以听。",
        96:"我想在网页上留一个录音按钮，路过的人也可以补充故事。",
        110:"我还是没懂，为什么一条路线会绕回起点？",
        127:"我很喜欢这段视频，雨停的时候刚好有一辆车开过。",
        141:"帮我给视频加一段字幕，让听不到声音的人也能跟上。",
        157:"我想把这段路写成一篇文章，送给那个陪我散步的人。",
        11:"我想给地图加一条沿着河走的路线，绕开车最多的那座桥。",
        28:"帮我把录音里经过的电车声留下来，那是这条街的声音。",
        49:"想把地图的起点换成码头，那里的风声更好听。",
        57:"我想把旧书店的门铃声写进这篇文章。",
        75:"帮我剪掉录音开始前试麦的那几秒。",
        85:"地图上的每条路，我都想用脚步声标出距离。",
        93:"文章开头换成卖花阿姨说的那句早安。",
        103:"第二段录音里有小孩的笑声，我想让它跟着画面出现。",
        132:"把文章的标题改短一点，只留下桥的名字。",
        146:"这次的录音多留几秒吧，能听见雨停下来的那一刻。",
        164:"最后，地图上那些没走过的街道，就先留白吧。",
        26:"这个界面做得特别好，入口一眼就能找到。",
        51:"你把路线讲得很清楚！",
        83:"这次的效果非常棒，录音也清晰了。",
        41:"这里的按钮设计太丑了，换个样式吧。",
        66:"这版字幕的可读性很差。",
        135:"你把文章改得太碎了。",
        33:"能不能把水声单独留下来？",
        89:"哪条路更适合傍晚散步？",
        99:"怎么把录音放进地图里？",
        134:"能不能换一个更短的标题？"}
    roots = ["codex", "claude", "kimi", "cursor", "agy"]
    # A synthetic year with an actual streak, a busy multi-agent day and seasonal interests.
    # Both demo modes feed the same chronological input into Album; only inclusion of excerpts differs.
    seasons = [
        ['调整界面','改网页配色','记录老街坐标','修复地图接口','润色文章','修改字体','怎么做定位','继续'],
        ['制作图表','改颜色','检查地图交互','对照表格','录音整理','继续','数据库去重','复习课件'],
        ['润色文章','做视频','调试代码','优化字幕','继续','复习课件','帮我改写','整理录音'],
        ['写作','润色文案','继续','做视频','业余写作','帮我改稿','复习课件','设计图标']]
    dates=sorted(seed.sample([i for i in range(3,363) if i<121 or i>146],149)+list(range(123,144)))
    for index,offset in enumerate(dates[:1] if profile=='debut' else dates):
        day = start + dt.timedelta(days=offset)
        channels = roots[:1] if profile in ("solo","debut") or (profile == "duo" and index != 11) else roots[:2] if profile == "band" and index%2 == 0 else [roots[index%5]]
        if profile=='band' and index==104:channels=[roots[i] for i in (1,3,0,4)]
        for j,key in enumerate(channels):
            room = key+str(index)
            amount = {"deep":15,"solo":1+int(index%5==1),"debut":3,"free":5}.get(profile,seed.randrange(3,10))
            if profile=='band':
                amount=([28,13,6,3][j] if index==104 else seed.randint(3,[6,9,10,18,7,11,12,6,15,19,23,14][day.month-1]))
            for order in range(amount):
                folder = "home" if profile == "loop" else str(index) if profile == "scout" or (profile=="band" and index%6==0) else str(index%11)
                folders[key,room] = "demo/"+folder
                hour = seed.choice([9,10,10,13,14,15,16,17,19,20,21,22,1])
                if index==127 and order==0 and j==0:hour=3
                epoch = (day+dt.timedelta(hours=hour,minutes=(order*7+seed.randrange(4))%60,seconds=order)).timestamp()
                if index==0:epoch=day.timestamp()+9*3600+order*267+j*1500
                body=seed.choice(seasons[(day.month-1)//3])
                if body=='继续' and order%5==1:body=['好的','再来','确认','开始'][index%4]
                if order==0 and j==0 and index in samples:body=samples[index]
                (picker.message if picker else album.message)(key,room,epoch,body)
                # Fictional selections exercise switches within an Agent and shared models across Agents.
                choices = {
                    'codex': ('gpt-5.2-codex','gpt-5.4','gpt-5.5'),
                    'claude': ('claude-sonnet-4.5','claude-opus-4.6','claude-opus-4.6'),
                    'cursor': ('claude-sonnet-4.5','gpt-5.4',None),
                    'kimi': ('kimi-k2.5','kimi-k2.5','kimi-k3'),
                    'agy': ('gemini-3-pro','gemini-3-flash','claude-opus-4.6')
                }
                model=choices[key][(day.month-1)//4]
                album.label(key,room,model,epoch)
                counts.setdefault(key, {"accepted":0})["accepted"] += 1
                if key != "cursor":
                    incoming=seed.randrange(6200,92000)
                    album.usage(key,room,epoch,incoming,seed.randrange(200,1300),int(incoming*seed.uniform(.54,.98)),model=model)
    facts = album.generate("Demo",folders,counts)
    facts["demo"] = True
    if picker:return (facts,*picker.finish(facts))
    return facts


def dump(path, body, overwrite=False):
    path = path.expanduser().absolute()
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    if path.is_symlink():
        raise ValueError("不能写入符号链接")
    if overwrite and path.exists():
        with path.open("rb") as stream:
            first = stream.read(512)
        if b"rewind-v1" not in first:
            raise ValueError("只允许覆盖本工具生成的文件")
    if path.exists() and not overwrite:
        raise ValueError("该文件已存在，请换一个输出文件名或使用 --force")
    import tempfile
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as stage:
        stage.write(body)
    source = Path(stage.name)
    try:
        if overwrite:
            os.replace(source, path)
        else:
            try:
                os.link(source, path)
            except FileExistsError:
                raise ValueError("该文件已存在，请换一个输出文件名")
            except OSError:
                # A removable drive may not support hard links. 'x' still guarantees no overwrite.
                import shutil
                with source.open("rb") as incoming, open(path,"xb",opener=lambda name,flags:os.open(name,flags,0o600)) as dest:
                    shutil.copyfileobj(incoming,dest)
    finally:
        source.unlink(missing_ok=True)
    return path


def load(path):
    return json.loads(path.expanduser().read_text(encoding="utf-8-sig"))


def options():
    parser = argparse.ArgumentParser(description="光轨 · 本地 AI 年度报告")
    parser.add_argument("action", choices=["build","scan","render","demo","brief","list"])
    parser.add_argument("--lang", choices=("zh", "en"), default="zh",
                        help="Report language / 年报语言 (zh, en)")
    parser.add_argument("--year", type=int, default=dt.date.today().year)
    parser.add_argument("--until", help="本机时区截止时刻，例如 2026-12-14T21:50:00")
    parser.add_argument("--name", default="我")
    parser.add_argument("--sources", help="仅扫描指定来源，英文逗号分隔；list 列出可选值")
    parser.add_argument("--chatgpt", type=Path, nargs="+", help="主动选择已导出的 conversations JSON")
    parser.add_argument("--memories",action="store_true",help="个人版，开启本地短摘分析，选中的原句将写入 HTML")
    parser.add_argument("--jsonl",type=Path,nargs="+",help="仅使用指定的通用输入文件，不扫描本机应用")
    parser.add_argument("--include-batches", action="store_true")
    parser.add_argument("--facts", type=Path)
    parser.add_argument("--story", type=Path)
    parser.add_argument("--picks",type=Path,help="仅用于 render --memories，可选的已核验摘录编排")
    parser.add_argument("--words",type=Path,help="覆盖通用短句的 JSON 文件，与统计分离")
    parser.add_argument("--work", help="本人确认的一件年度代表作名称")
    parser.add_argument("--theme", choices=THEMES)
    parser.add_argument("--profile", choices=["band","duo","deep","loop","scout","free","solo","debut"],default="band")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--open", action="store_true")
    parser.add_argument("--force", action="store_true", help="仅覆盖明确指定的本工具输出")
    return parser.parse_args()


def selected_sources(args):
    """Preserve the caller’s scope even if one of the files has no records."""
    selected = set(k.strip() for k in args.sources.split(",")) if args.sources else None
    if selected and selected - set(SOURCES):
        raise ValueError("未知来源；请先运行 list")
    if args.sources is not None and not args.sources.strip():raise ValueError("请选择有效来源")
    if args.chatgpt:
        if selected is None:selected={"chatgpt"}
        elif "chatgpt" not in selected:raise ValueError("导出文件需指定 --sources chatgpt 或去掉 --sources")
    if selected and "chatgpt" in selected and not args.chatgpt:
        raise ValueError("chatgpt 需要通过 --chatgpt 指定用户导出文件")
    if args.jsonl and (selected or args.chatgpt):
        raise ValueError("--jsonl 只读指定文件，不与其他来源混用")
    return selected


def main():
    args = options()
    if args.action == "list":
        print(json.dumps(SOURCES, ensure_ascii=False, indent=2))
        return 0
    if args.force and not args.out:
        raise ValueError("--force 须同时指定 --out")
    if not 2000 <= args.year <= 2099:
        raise ValueError("年份应在 2000 到 2099 年之间")
    quotes=edition=None
    if args.picks and not (args.action=="render" and args.memories):
        raise ValueError("--picks 只能与 render --memories 一起使用")
    if args.memories and args.action not in ("build","demo","render"):
        raise ValueError('原始快照不含输入原文。请使用 build --memories 或 demo --memories')
    if (args.jsonl or args.chatgpt or args.sources) and args.action not in ("build","scan"):
        raise ValueError("指定数据来源时请使用 build 或 scan")
    if args.action in ("build", "scan"):
        selected = selected_sources(args)
        end = dt.datetime.fromisoformat(args.until.replace("Z", "+00:00")).timestamp() if args.until else time.time()
        print("仅在本机处理。"+("选中的短摘会写进私人 HTML，请勿转发整个文件。" if args.memories else "只输出统计和白名单常用短句。"), file=sys.stderr,flush=True)
        facts,audit,quotes,edition=gather(clean(args.name,18,"昵称"),args.year,min(end,time.time()),selected,
            args.chatgpt,args.jsonl,progress=lambda label:print("• "+label,file=sys.stderr,flush=True),
            batches=args.include_batches,memories=args.memories)
        if facts:
            print("已计入 "+str(len(facts["agents"]))+" 个来源，共 "+str(facts["count"])+" 条输入。",file=sys.stderr)
            if args.memories:print("已在本机筛选可用的短摘与项目。",file=sys.stderr)
            missing=[SOURCES[k] for k in SOURCES if selected and k in selected and k not in facts["agents"]]
            if missing:print("没有有效记录的指定来源："+ "、".join(missing),file=sys.stderr)
        if not facts:
            print(json.dumps(audit, ensure_ascii=False), file=sys.stderr)
            raise ValueError("没有找到该年份可归属的有效输入。请检查年份、来源、读取权限或先试试 demo。")
        for key, values in audit.items():
            if values.get("errors") or values.get("zstd") or values.get("malformed"):
                print("读取提示：", facts["sourceNames"].get(key,key), dict(values), file=sys.stderr)
            if values.get("zstd"):
                print("部分压缩日志无法解压，可能已损坏或使用了外部字典。", file=sys.stderr)
    elif args.action == "demo":
        if args.memories:facts,quotes,edition=demo(args.year,args.profile,True)
        else:facts=demo(args.year,args.profile)
    else:
        if not args.facts:
            raise ValueError("请用 --facts 指定 scan 生成的快照")
        facts = unpack(load(args.facts))
        if args.action=="render" and args.memories:
            from recall import from_snapshot
            print("正在本机复核快照列出的来源。选中的原句会写入个人 HTML。",file=sys.stderr)
            quotes,edition=from_snapshot(facts,load(args.picks) if args.picks else None)
    if args.action == "brief":
        print(json.dumps(context(facts,args.work),ensure_ascii=False,indent=2))
        return 0
    suffix = ".json" if args.action == "scan" else ".html"
    if args.action == "scan":
        body = json.dumps(pack(facts), ensure_ascii=False, indent=2)
    else:
        edit = compile_overlay(facts, load(args.story) if args.story else None, args.work, args.theme)
        body = render(facts, edit, quotes, edition,load(args.words) if args.words else None, lang=args.lang)
    filename = args.out or Path.cwd()/("Rewind-"+str(facts["year"])+"-"+str(time.time_ns())[-10:]+suffix)
    if filename.suffix != suffix:
        raise ValueError("输出文件需以 "+suffix+" 结尾")
    result = dump(filename, body, args.force)
    print(str(result),flush=True)
    if args.open and suffix == ".html":
        webbrowser.open(result.as_uri())
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, TypeError, IndexError, KeyError, AttributeError) as exc:
        print("生成失败："+(str(exc) if type(exc) is ValueError else type(exc).__name__), file=sys.stderr)
        raise SystemExit(2)
