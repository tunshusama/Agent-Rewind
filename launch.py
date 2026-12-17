"""Optional local launcher. No history is read before a mode is selected."""
import datetime as dt
from pathlib import Path
import subprocess,sys
from sources import SOURCES
def run():
    print('光轨 · Agent Rewind\n1　看虚构示例（不扫描本机）\n2　生成我的统计版\n3　生成私人回忆版（含选中的输入原句）\n4　改几句话，生成可分发的 Skill 与虚构样例\n其他键退出')
    reply=input('选择 1 / 2 / 3 / 4　').strip()
    if reply not in ('1','2','3','4'):return
    now=dt.datetime.now()
    if reply=='4':
        path=input('拖入从「改改文字」下载的文案 JSON，直接回车使用模板默认文案　').strip()
        folder=Path.home()/'Agent Rewind'/('分发版-'+now.strftime('%Y%m%d-%H%M%S-%f'))
        command=[sys.executable,'-B',str(Path(__file__).with_name('share.py')),
                 '--out',str(folder/'Agent-Rewind-Skill.zip'),'--demo',str(folder/'模拟体验.html')]
        if path:
            if sys.platform!='win32' and not Path(path).expanduser().is_file():
                import shlex
                try:
                    paths=shlex.split(path)
                    if len(paths)==1:path=paths[0]
                except ValueError:pass
            command.extend(['--words',path.strip(chr(34)).strip(chr(39))])
        code=subprocess.call(command)
        if not code:
            print('仅含模板和示例，保存在个人主目录下的 Agent Rewind 文件夹。')
            input('回车退出　')
        raise SystemExit(code)
    lang = "en" if input("报告语言 / Report language [中文 / en] ").strip().lower() in ("en", "english") else "zh"
    text=input('年份，直接回车使用今年　').strip()
    if text and (not text.isascii() or not text.isdigit() or not 2000<=int(text)<=2099):
        raise SystemExit('请输入有效年份')
    year=str(int(text) if text else now.year)
    dest=Path.home()/'Agent Rewind'/('Rewind-'+year+'-'+now.strftime('%m%d-%H%M%S-%f')+'.html')
    args=[sys.executable,'-B',str(Path(__file__).with_name('rewind.py')),'demo' if reply=='1' else 'build','--lang',lang,'--year',year,'--out',str(dest),'--open']
    if reply in ('1','3'):args.append('--memories')
    if reply!='1':
        print('　'.join(k+' / '+v for k,v in SOURCES.items() if k!='chatgpt'))
        subset=input('读取哪些本机来源？输入英文 id，逗号分隔。回车读取全部可识别的本机来源　').strip()
        if subset:args.extend(['--sources',subset])
    raise SystemExit(subprocess.call(args))
if __name__=='__main__':
    try:run()
    except (KeyboardInterrupt,EOFError):pass
