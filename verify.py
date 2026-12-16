"""Read-only, offline integrity checks. Never print names, text excerpts, or personal file paths."""
from pathlib import Path
import argparse,base64,json,re
from html.parser import HTMLParser
from metrics import validate
from story import digest,unpack,context
class Inspect(HTMLParser):
    def __init__(self):
        super().__init__();self.assets=0;self.csp='';self.audio=False
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=='meta' and d.get('http-equiv','').lower()=='content-security-policy':
            self.csp=d.get('content','')
        for attr in ['href','src','srcset','poster']:
            if attr in d:
                val=d[attr]
                if not val.startswith('data:') or ';base64,' not in val:raise ValueError('发现未内联的资源')
                if not base64.b64decode(val.split(',',1)[1],validate=True):raise ValueError('空资源')
                self.assets+=1
                if tag=='audio':self.audio=True

def check(path,bundle=None):
    body=path.read_text(encoding='utf-8')
    p=Inspect();p.feed(body)
    if not p.audio or not p.assets or body.count('data:font/woff2;base64,')<2:raise ValueError('缺少必需内嵌资源')
    for rule in ("default-src 'none'","connect-src 'none'","base-uri 'none'","form-action 'none'"):
        if rule not in p.csp:raise ValueError('离线策略缺失')
    if re.search(r'@@[A-Z]+@@|__KEYBED__|__FIBRE__|__ANTON__|__HAN__',body):raise ValueError('存在未编译的占位符')
    m=re.search(r'<script id="data" type="application/json">(.*?)</script>',body,re.S)
    if not m:raise ValueError('缺少年报数据')
    data=json.loads(m[1]);f=data['facts'];s=data['story']
    if digest(f)!=s['id'] or (bundle and unpack(bundle)!=f):raise ValueError('快照核验失败')
    validate(f)
    basis=context(f,s['refs'].get('work'),s['refs'].get('topic'))
    if s['refs']!=basis['refs'] or sorted(s['tracks'])!=sorted(basis['tracks']):
        raise ValueError('数据引用与快照不一致')
    if f['count']!=sum(f['calendar']) or sum(f['months'])!=f['count'] or sum(a['count'] for a in f['agents'].values())!=f['count']:
        raise ValueError('合计校验失败')
    if f['days']!=sum(v>0 for v in f['calendar']):raise ValueError('活跃天数校验失败')
    if any(t['count']!=sum(t['months']) for t in f['topics'].values()):raise ValueError('话题合计校验失败')
    if any(item['agent'] not in {a['name'] for a in f['agents'].values()} or not f['first']<=item['date']<=f['last'] for item in data.get('memories',[])):
        raise ValueError('摘录来源校验失败')
    m=data.get('memories',[])
    ed=data.get('edition',{})
    if m or ed:
        if len(m)>1 or len(ed['synopses'])!=len(m) or ed.get('first')!=(0 if m else None):
            raise ValueError('首问索引不符')
        if m and (m[0]['date']!=f['first'] or m[0]['agent']!=f['agents'][f['firstAgent']]['name'] or not isinstance(m[0].get('excerpt'),str) or not 1<=len(m[0]['excerpt'])<=120):
            raise ValueError('首句日期或来源不符')
        if len(ed['notebooks'])>3 or len(ed['echoes'])>4 or any(not isinstance(line,str) or not 2<=len(line)<=24 for line in ed['echoes']):
            raise ValueError('项目或短句长度不符')
        for book in ed['notebooks']:
            if not all(isinstance(book[field],str) and book[field] for field in ('tab','title','summary','glyph')):
                raise ValueError('项目摘要不完整')
    feedback=data.get('feedback')
    groups=ed.get('feedbackGroups',{})
    classified=dict(praise=0,criticism=0,neutral=0)
    if not isinstance(groups,dict):
        raise ValueError('反馈候选格式不符')
    for key,row in groups.items():
        if (not key.isdigit() or not isinstance(row,list) or len(row)!=2
                or type(row[0]) is not int or row[0]<1 or row[1] not in tuple(classified)):
            raise ValueError('反馈候选格式不符')
        classified[row[1]]+=row[0]
    totals=(feedback or {}).get('totals',{})
    if (sum(classified.values())>f['count'] or any(classified[k]>totals.get(k,0) for k in ('praise','criticism'))
            or classified['neutral']+sum(totals.values())>f['count']):
        raise ValueError('反馈候选频次与总数不符')
    if feedback:
        if feedback['snapshot']!=s['id'] or feedback['count']!=f['count'] or not 0<sum(feedback['totals'].values())<=f['count']:
            raise ValueError('反馈快照不符')
        summarized=feedback.get('summarized') or {}
        for name in ('praise','criticism'):
            lines=feedback['samples'][name]
            if not 0<=len(lines)<=min(3,feedback['totals'][name]) or any(not isinstance(q,str) or not 1<=len(q)<=28 for q in lines):
                raise ValueError('反馈短句不符')
            indices=summarized.get(name,[])
            if not isinstance(indices,list) or any(type(idx) is not int or not 0<=idx<len(lines) for idx in indices):
                raise ValueError('反馈摘要索引不符')
    return {'ok':True,'demo':bool(f.get('demo')),'sources':len(f['agents']),'assets':p.assets,
            'moments':len(data.get('memories',[])),'chapters':2+len(s['tracks'])+bool(ed.get('notebooks'))+bool(feedback)}
if __name__=='__main__':
    cli=argparse.ArgumentParser();cli.add_argument('html',type=Path);cli.add_argument('--facts',type=Path)
    opt=cli.parse_args()
    try:print(json.dumps(check(opt.html,json.loads(opt.facts.read_text(encoding='utf-8')) if opt.facts else None)))
    except (ValueError,IndexError,AttributeError,TypeError,KeyError,OSError):
        raise SystemExit('校验失败，请从原始输入重新生成。')
