"""Make a new distributable Skill from six public phrases. No scan, no directory walking."""
from pathlib import Path, PurePosixPath
import argparse,io,hashlib,json,re,stat,sys,zipfile
from story import wording,render,compile_overlay
from rewind import demo,load

HERE=Path(__file__).resolve().parent
LABELS=('cover','first','partners','topics','guess','end')

def allowlist():
    raw=(HERE/'manifest.json').read_bytes()
    checked=json.loads(raw)
    # Nothing is collected recursively, including when the folder contains downloaded reports.
    result={'manifest.json':raw}
    for name,expected in checked.items():
        path=PurePosixPath(name)
        if not re.fullmatch(r'[A-Za-z0-9_./-]+',name) or any(p.startswith('.') for p in path.parts) or path.is_absolute():
            raise ValueError('模板文件名不合法')
        file=HERE/path
        if file.is_symlink() or file.resolve()!=file.absolute() or not file.is_file():
            raise ValueError('模板文件已移动，请使用原始压缩包')
        content=file.read_bytes()
        if hashlib.sha256(content).hexdigest()!=expected:
            raise ValueError('模板代码或素材已改变，请解压原版后只替换 wording.json')
        result[name]=content
    return result

def bundle(copy):
    data=allowlist()
    if set(copy)!=set(LABELS):raise ValueError('只接受六个通用文案字段')
    data['wording.json']=(json.dumps({k:copy[k] for k in LABELS},ensure_ascii=False,indent=2)+'\n').encode('utf8')
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w') as z:
        for name,blob in sorted(data.items()):
            i=zipfile.ZipInfo('agent-rewind/'+name,(2026,1,1,0,0,0))
            i.create_system=3
            i.external_attr=(stat.S_IFREG|(0o755 if name=='start.command' else 0o644))<<16
            i.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(i,blob,compresslevel=9)
    with zipfile.ZipFile(stream) as archive:
        if archive.testzip() is not None:raise ValueError('压缩包自检失败')
    return stream.getvalue()

def new_path(path,ending):
    path=path.expanduser().absolute()
    if path.is_symlink() or path.exists():raise ValueError('文件已存在，请换一个名字')
    if path.suffix.lower()!=ending:raise ValueError('请选择 '+ending+' 文件名')
    return path

def main():
    parser=argparse.ArgumentParser(description='仅打包模板、固定素材和通用文案。不会读取聊天。')
    parser.add_argument('--out',type=Path,required=True,help='新的 .zip 文件')
    parser.add_argument('--words',type=Path,help='可选的六句文案 JSON，默认读取同目录 wording.json')
    parser.add_argument('--demo',type=Path,help='同时生成虚构示例 .html')
    args=parser.parse_args()
    out=new_path(args.out,'.zip')
    example=new_path(args.demo,'.html') if args.demo else None
    supplied=load(args.words) if args.words else None
    if supplied is not None and (not isinstance(supplied,dict) or set(supplied)-set(LABELS)):
        raise ValueError('请提供通用文案 JSON，勿传入个人年报、快照或回忆清单')
    copy=wording(supplied)
    preview=None
    if example:
        stats,quotes,chapters=demo(2026,'band',True)
        preview=render(stats,compile_overlay(stats),quotes,chapters,copy)
    body=bundle(copy)
    out.parent.mkdir(parents=True,exist_ok=True)
    with out.open('xb') as target:target.write(body)
    if example:
        example.parent.mkdir(parents=True,exist_ok=True)
        with example.open('x',encoding='utf8',newline='') as target:target.write(preview)
    print('已生成只含模板和六句公开文案的 Skill。发布前请确认文案适合公开。')
    print(out)
    if example:print(example)

if __name__=='__main__':
    try:main()
    except (KeyError,ValueError,TypeError,OSError) as e:
        raise SystemExit(str(e) if type(e) is ValueError else '打包失败，请核对文案与路径。')
