"""Optional private edition. Match a verified local snapshot; keep raw inputs in memory only."""
import datetime as dt
import hashlib
import re
from pathlib import Path
from collections import Counter
from album import Album, session_flags, Reader, platform_data

def read_year(facts):
    # Source filtering and exclusion remain the engine's own.
    end=dt.datetime.fromisoformat(facts['asOf']).timestamp()+59.999
    a=Album(facts['year'],end)
    messages={}
    def keep(key,room,epoch,text):
        status=a.message(key,room,epoch,text)
        if status is None:messages[id(a.events[-1])]=text
        return status
    home=Path.home()
    reader=Reader(home,keep,appdata=platform_data(home))
    reader.run(select=set(facts['agents']))
    excluded=set() if facts['includeBatches'] else session_flags(a.events)
    entries=sorted((e for e in a.events if e[1:3] not in excluded),key=lambda e:e[0])
    return [(e[0],e[1],e[3],messages[id(e)]) for e in entries]

def verified_inputs(facts,events):
    """The snapshot stores cut-off minutes. Match the prefix against independent totals."""
    import calendar
    events=events[:facts['count']]
    if len(events)!=facts['count'] or not events:raise ValueError('本地输入不足，不能还原原快照')
    by_day=Counter();by_source=Counter();by_topic=Counter();by_hour=Counter()
    for d,k,tags,t in events:
        by_day[d.timetuple().tm_yday-1]+=1
        by_source[k,d.month]+=1
        by_hour[d.hour]+=1
        for label in tags:by_topic[label,d.month]+=1
    checks=[
        str(events[0][0].date())==facts['first'],events[0][1]==facts['firstAgent'],
        [by_day[d] for d in range(366 if calendar.isleap(facts['year']) else 365)]==facts['calendar'],
        [by_hour[h] for h in range(24)]==facts['hours'],
        all([by_source[k,m] for m in range(1,13)]==a['months'] for k,a in facts['agents'].items()),
        all([by_topic[k,m] for m in range(1,13)]==a['months'] for k,a in facts['topics'].items())
    ]
    if not all(checks):raise ValueError('本地输入与快照的时间、来源或话题分布不符，略过原文')
    return events

def sha(text):
    return hashlib.sha256(text.encode('utf8')).hexdigest()

def reviewed_quotes(facts,events,selection):
    """An allowlist of reviewed ranges, never a dump of chat history."""
    events=verified_inputs(facts,events)
    lookup={(d.strftime('%m%d'),source,sha(text)):(d,text) for d,source,_,text in events}
    quotes=[]
    for ref in selection:
        key=ref['date'],ref['agent'],ref['hash']
        if key not in lookup:raise ValueError('未找到已核验摘录，请重新选取')
        date,text=lookup[key]
        excerpt=text[ref['start']:ref['end']]
        if not excerpt or len(excerpt)>86 or sha(excerpt)!=ref['check'] or re.search(r'[/\\@#<>\[\]{}]|[\x00-\x1f]|\d{5,}|(?:sk-|ghp_|eyJ)[A-Za-z0-9_-]{8,}|密钥|口令|密码|API.?key|secret|token\b',excerpt,re.I):
            raise ValueError('摘录未通过隐私与完整性核验')
        quotes.append(dict(date=str(date.date()),agent=facts['agents'][key[1]]['name'],excerpt=excerpt,whole=excerpt==text))
    if quotes[0]['excerpt']!=events[0][3] or not quotes[0]['whole']:
        raise ValueError('第一条输入核验失败')
    return quotes

def from_snapshot(facts, overrides=None):
    """Re-read only the same native sources, on explicit --memories opt-in."""
    from sources import SOURCES
    from story import digest,clean
    from narrative import make_chapters
    if facts.get('demo') or set(facts['agents'])-set(SOURCES) or 'chatgpt' in facts['agents']:
        raise ValueError('该快照无法从本地原生日志复核。请用 demo --memories 或 build --memories 重读授权的输入。')
    if overrides is not None:
        if not isinstance(overrides,dict) or set(overrides)!={'id','selection','edition'} or overrides['id']!=digest(facts):
            raise ValueError('摘录清单与统计快照不匹配')
        if not isinstance(overrides['selection'],list) or not 1<=len(overrides['selection'])<=32:
            raise ValueError('需要 1 至 32 段已核验摘录')
        for ref in overrides['selection']:
            if not isinstance(ref,dict) or set(ref)!={'hash','date','agent','start','end','check'}:
                raise ValueError('摘录清单字段不完整')
            if not (isinstance(ref['start'],int) and isinstance(ref['end'],int) and 0<=ref['start']<ref['end'] and ref['end']-ref['start']<=86):
                raise ValueError('无效摘录范围')
            if not all(re.fullmatch('[a-f0-9]{64}',ref[field]) for field in ['hash','check']):
                raise ValueError('摘录校验格式错误')
        edition=overrides['edition']
        if (not isinstance(edition,dict) or not {'first','notebooks','synopses'}<=set(edition)
                or set(edition)-{'first','notebooks','synopses','sides','thoughts'}):
            raise ValueError('编排目录不完整')
        n=len(overrides['selection'])
        if edition['first']!=0 or len(edition['synopses'])!=n:raise ValueError("摘录编排与数量不符")
        for text in edition['synopses']:clean(text,62,'回顾')
        books=edition['notebooks']
        if not isinstance(books,list) or len(books)>3:raise ValueError("最多可放三个项目")
        for book in books:
            if not isinstance(book,dict):raise ValueError("项目格式错误")
            tab=clean(book['tab'],6,'项目按键')
            clean(book.get('title',tab),9,'项目名称')
            clean(book.get('summary') or book.get('insight'),34,'摘要')
            refs=book['entries']
            if (not isinstance(refs,list) or len(refs)!=3 or book['glyph'] not in ('cut','talk','check')
                    or not all(type(x) is int and 0<=x<n for x in refs) or len(set(refs))!=3):
                raise ValueError('每项需关联三条不同的已核验摘录')
        events=read_year(facts)
        selected=reviewed_quotes(facts,events,overrides['selection'])
        from feedback import aggregate
        return selected,dict(first=0,notebooks=books,synopses=edition['synopses'],
                             feedback=aggregate(facts,verified_inputs(facts,events)))
    return make_chapters(facts,verified_inputs(facts,read_year(facts)))
