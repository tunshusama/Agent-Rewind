"""Adapters for the same Album engine. Explicit JSONL files are isolated from local discovery."""
from pathlib import Path
import json, re
from collections import Counter
import album as accounting
from sources import SOURCES, Reader, platform_data, timestamp
from narrative import Collector, width

def read_portable(reader, files):
    """Accept only explicit user rows. Do not walk paths contained in the JSONL."""
    names={}
    lookup={s.casefold():k for k,v in SOURCES.items() for s in (k,v)}
    invalid=0;accepted=0
    for file in files:
        file=Path(file).expanduser()
        if not file.is_file() or file.is_symlink() or file.suffix.lower()!='.jsonl':
            raise ValueError('请提供本地的普通 .jsonl 文件')
        with file.open('r',encoding='utf-8-sig') as stream:
            for rownum,line in enumerate(stream,1):
                if not line.strip():continue
                try:
                    if len(line)>2000000:raise ValueError
                    row=json.loads(line)
                    if not isinstance(row,dict):raise ValueError
                    if row.get('role')!='user':continue
                    if not isinstance(row.get('session'),(str,int)) or not str(row['session']).strip():raise ValueError
                    if row.get('automated') or row.get('is_subagent'):continue
                    text=row['text'];label=row['agent'].strip()
                    if not isinstance(text,str) or not label:raise ValueError
                    if not re.fullmatch(r'[\w .+\-]{1,24}',label) or width(label)>13:
                        raise ValueError
                    if label.casefold() not in lookup:
                        if len(names)>=20:raise ValueError
                        key='local'+str(len(names)+1)
                        names[key]=label;lookup[label.casefold()]=key
                        reader.audit[key]=Counter()
                    key=lookup[label.casefold()]
                    reader.active=key
                    epoch=timestamp(row['timestamp'])
                    room=row['session']
                    if not isinstance(room,(str,int)) or not str(room).strip():raise ValueError
                    if 'project' in row and isinstance(row['project'],str):
                        reader.remember(str(room),row['project'])
                    before=reader.log.get('accepted',0)
                    reader.submit(room,epoch,text,row.get('id'),model=row.get('model'))
                    if reader.log.get('accepted',0)>before:
                        accepted+=1
                        if 'usage' in row:
                            reader.charge(str(room),epoch,row['usage'],('input','output','cached','cache_write'),inclusive=True,model=row.get("model"))
                except (TypeError,ValueError,KeyError,AttributeError,OverflowError,RecursionError):
                    invalid+=1
    if not accepted:
        raise ValueError('没有可用的用户输入，请核对年份和 JSONL 的 role、agent、timestamp、session、text 字段')
    if invalid:
        import sys
        print('已跳过 %d 条格式不完整或标签不合规的记录。'%invalid,file=sys.stderr)
    return {k:dict(v) for k,v in reader.audit.items() if v},names

def gather(name,year,until,selected=None,chatgpt=None,jsonl=None,progress=None,batches=False,memories=False,home=None,return_records=False):
    home=Path.home() if home is None else Path(home)
    a=accounting.Album(year,until)
    picker=Collector(a) if memories else None
    receive=picker.message if picker else a.message
    since=a.start-172800
    reader=Reader(home,receive,imported=chatgpt,appdata=platform_data(home),metering=a.usage,modeling=a.label,since=since)
    names={}
    if jsonl:
        if selected or chatgpt:raise ValueError('--jsonl 只读指定文件，不能与 --sources 或 --chatgpt 混用')
        audit,names=read_portable(reader,jsonl)
    else:
        audit=reader.run(select=selected,progress=progress)
    # Extra display labels exist only for this CLI call. Never change the source readers or coding rules.
    old=accounting.SOURCES
    try:
        if names:accounting.SOURCES={**old,**names}
        facts=a.generate(name,reader.workspace,audit,batches)
        if picker and facts:
            if return_records:
                extracts,scenes,records=picker.finish(facts,return_records=True)
                return facts,audit,extracts,scenes,(records,dict(reader.workspace),dict(accounting.SOURCES))
            extracts,scenes=picker.finish(facts)
        else:
            extracts,scenes=None,None
    finally:
        accounting.SOURCES=old
    if return_records:
        return facts,audit,extracts,scenes,None
    return facts,audit,extracts,scenes
