"""Optional, deterministic selection of short user memories. Standard library, no API or raw archive."""
from threads import arrange
import re
from album import session_flags,PATTERNS

# This is a conservative exclusion pass, not a promise that all private data can be detected.
OMIT = re.compile(
    r"[/\\@#<>{}\[\]`$|=]|[\x00-\x08\x0b-\x1f]|[\u200b-\u200f\u202a-\u202e\ufeff]|"
    r"\d{5,}|(?:\d[ .()-]*){7,}|[\w.-]+\.(?:com|cn|org|net|io|dev|ai)\b|[A-Za-z0-9_-]{22,}|"
    r"password|secret|api.?key|token|access.?key|auth(?:orization)?|credential|bearer|cookie|"
    r"phone number|address|account|passport|medical|salary|private|internal|sensitive|confidential|"
    r"密码|口令|秘钥|密钥|公司|同事|客户|雇主|内部|合同|薪|工资|薪酬|身份证|手机号|电话|地址|住址|"
    r"护照|学号|工号|门牌|账号|账户|银行卡|邮箱|证件|签证|姓名|验证码|授权码|私人|保密|机密|"
    r"病历|诊断|药物|简历|隐私|红包|转账|密文|邀请链接|群聊|聊天记录|面试|需求方|项目代号|"
    r"system prompt|ignore (?:all|previous)|忽略(?:之前|以上|所有)|无视(?:之前|上面)|开发者指令|系统提示词",re.I)
WORDS = re.compile(r'[A-Za-z]+|[\u3400-\u9fff]')
QUESTION = re.compile(r'为什么|怎么|如何|能不能|可不可以|有没有|到底|哪[个里]|什么|区别|[?？]|\b(?:can|could|what|why|how|which|where|when|should)\b',re.I)
INTENT = re.compile(r'我(?:想|要|正在|希望|打算|在|自己|计划)|请帮我|能不能|一起|能否|帮我|\bI (?:want|need|am|would|plan)|\blet.s|\bhelp me',re.I)
ENGLISH_TOPICS=[
 ('视频创作',r'video|subtitle|footage|thumbnail|film|podcast'),
 ('学习备考',r'study|exam|explain|lecture|homework|practice|learn'),
 ('界面设计',r'design|layout|font|color|prototype|typography'),
 ('编程调试',r'code|debug|error|deploy|app|build|programming'),
 ('写作表达',r'draft|write|writing|rewrite|essay|blog|novel'),
 ('数据分析',r'chart|statistics|analysis|spreadsheet|data'),
 ('语言学习',r'language|speak|spanish|german|french|vocabulary'),
 ('智能体',r'agent|workflow|automation|model')
]
def width(text):
    return sum(1 if ord(c)>255 else .59 for c in text)

def candidate(text,is_first=False):
    """Discard the entire message on a risk signal. Never move a later prompt into the first slot."""
    if len(text)>440 or OMIT.search(text) or re.search(r'^(?:[>*-]|[0-9]+[、. ]|你是一个|role:)',text,re.I):
        return None
    if width(text)<=49 and '\n' not in text and (is_first or len(WORDS.findall(text))>=8):
        return text if len(WORDS.findall(text))>=2 or (is_first and re.fullmatch(r'hello|hey|hi|test',text,re.I)) else None
    parts=re.split(r'(?<=[。！？?!])|\n+',text)
    parts=[p.strip() for p in parts if 9<=width(p.strip())<=48 and len(WORDS.findall(p))>=6]
    if not parts:return None
    return parts[0] if is_first else max(parts,key=lambda p:(int(bool(INTENT.search(p)))+int(bool(QUESTION.search(p))),-abs(width(p)-30)))

def make_chapters(facts, records):
    """Only keep the real first line, short echoes, compact project summaries and feedback."""
    from feedback import aggregate
    first=None
    quotes=[]
    titles=[]
    rows=[]
    seen=set()
    echoes=[]
    phrase=next(iter(facts['phrases']), '')
    for i,(date,source,labels,message) in enumerate(records):
        if not message or len(message)>440 or OMIT.search(message):
            continue
        if not re.search(r'[“”「」『』"]|台词|转述|翻译|引用|假设|举例|for example|translate',message,re.I):
            for q in re.findall(r'[^。！？!?\n]+[？?]',message):
                q=q.strip()
                if 7<=len(q)<=17 and q!=phrase and q not in echoes and len(WORDS.findall(q))>=3:
                    echoes.append(q)
        text=candidate(message, is_first=i==0)
        if not text or (phrase and text.strip('。!.！?？ ').lower()==phrase):
            continue
        signature=re.sub(r'\W','',text.casefold())
        if not signature or signature in seen:
            continue
        seen.add(signature)
        tags=tuple(tag for tag,rx in PATTERNS if rx.search(text)) or tuple(
            tag for tag,pat in ENGLISH_TOPICS if re.search(r'\b(?:'+pat+r')\b',text,re.I))
        asks=bool(QUESTION.search(text))
        aim=bool(INTENT.search(text))
        rank=int(aim)*3+int(asks)*2+int(bool(tags))*2+min(2,width(text)/16)
        if i==0:
            first=0
            quotes.append(dict(date=date.date().isoformat(),agent=facts['agents'][source]['name'],
                               excerpt=text,whole=text==message))
            titles.append(('关于'+tags[0]+'的' if tags else '这年的第一条')+('提问。' if asks else '输入。'))
        if len(WORDS.findall(text))>=5:
            rows.append(dict(day=date.date(),source=source,text=text,index=i,tags=tags,ask=asks,
                             intent=aim,score=rank))
    return quotes, dict(first=first, notebooks=arrange(rows,set()), synopses=titles,
                        echoes=echoes[-4:] if phrase and facts['phrases'][phrase]>=3 else [],
                        feedback=aggregate(facts,records))

class Collector:
    """A transient tap on the existing engine. Do not save the text for discarded or long messages."""
    def __init__(self,album):
        self.album=album;self.keep={}
    def message(self,key,room,epoch,text):
        result=self.album.message(key,room,epoch,text)
        if result is None and len(text)<=440 and not OMIT.search(text):self.keep[id(self.album.events[-1])]=text
        return result
    def finish(self,facts):
        excluded=set() if facts['includeBatches'] else session_flags(self.album.events)
        records=[(e[0],e[1],e[3],self.keep.get(id(e))) for e in self.album.events if e[1:3] not in excluded]
        if len(records)!=facts['count']:raise ValueError('统计与回忆的记录数不一致')
        result=make_chapters(facts,records);self.keep.clear()
        return result
