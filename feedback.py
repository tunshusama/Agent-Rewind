"""Conservative praise and criticism cues on authorized user inputs only."""
import re
from story import digest

skip=re.compile(r'台词|转述|别人说|如果你|举例|翻译|扮演|他说|她说|原文是|引用|歌词|小说|假如|假设|粉丝说|观众说|我自己写|我写的|我做的|人家做|我自己的|我做得|我写得|我自己|人家|不够好不好|好不好|好看吗|你觉得.{0,8}(?:吗|么)|例如|比如|你是一个|respond to|translate|for example',re.I)
praise=re.compile(r'^(?:哇[，！! ]*)?(?:太棒了?|真棒|非常棒|很棒|太厉害了|牛逼|很好|不错|太好了|完美|真不错|很好看|厉害|好厉害|太牛了|太赞了|漂亮)(?:[，。！! ,\n]|$)|(?:做|改|写|画|剪|生成|处理|完成|总结|回答|讲|说)[得的](?:非常|特别|太|真|很|挺|蛮|非常非常|特别特别|太太)+(?:棒|好(?!像|多|吗|奇)|不错|赞|漂亮|到位|精彩|清楚|满意)|你(?:这|的|刚).{0,10}(?:很好[，。！!]|非常棒|特别好|真不错|太厉害|太牛了)|(?:效果|结果|这次|这版|这个版本|你做的).{0,8}(?:很满意|非常满意|超乎我的预料|超出我的预期|特别好|非常棒|很不错|非常好)|(?:非常|特别)棒[，。！!]|(?:了|啊|对齐了)[，,。]很好[ ，。！!]|(?:great job|well done|nicely done|nice work|excellent job|looks great|you nailed it|great work)\b',re.I)
crit=re.compile(r'你(?:眼瞎|脑子|有病|是不是傻|是傻|他妈|真蠢|个笨|在搞什么|到底在干嘛|听不懂人话|又没执行|太让我失望)|(?:你|让你).{0,6}气死我?了|对你.{0,6}失望|(?:你|这次|结果|效果).{0,8}(?:瞎编|胡说|瞎扯|敷衍|离谱|很糟糕|不满意|让我失望|乱改)|(?:太丑|好丑|更丑|丑爆|太烂|太敷衍|完全不行|太潦草|太单调|太不详细|非常不满意|非常丑|很丑|太难看)|(?:画|写|做|改|剪|选|断)[得的](?:也|都|全都)?(?:很差|好差|不好|太碎|太素|太抽象|很烂|太浅|太差|真的是丑)|(?:你|这个|这版|这里|现在|排布|画面|效果|可读性|字幕|模型|布局|界面|设计|部分|大纲|断句).{0,10}(?:不好看|太差|太丑|丑多了|完全不对|有点丑|很差|差很多)|(?:terrible job|you messed up|you idiot|you screwed up|this is wrong|this looks terrible|you got it wrong|this is awful|you ignored)\b',re.I)
def classify(text):
 from narrative import sanitize
 if not text or len(text)>260:return
 text=sanitize(text)
 if not text:return
 t=re.sub('“[^”]*”|「[^」]*」|‘[^’]*’|"[^"]*"','…',text)
 if skip.search(t) or re.search(r"是不是太|是不是有点|并不丑|没那么丑|不算丑|不是很差|不觉得.{0,6}丑|不要说|不太丑",t):return
 pos=praise.search(t)
 neg=crit.search(t)
 if pos and re.search(r'不是很好|不太好|并不|不满意|并没有|没做得|不觉得',t):pos=None
 if pos and re.search(r"\b(?:not|no|never|wasn.t|isn.t)\b.{0,15}(?:great|well done|excellent|nice)",t,re.I):pos=None
 if bool(pos)==bool(neg):return
 return ('praise' if pos else 'criticism'),(pos or neg).group()

def aggregate(facts, records):
    """Count once per accepted input, across all sources. Never count quoted instructions."""
    totals = dict(praise=0, criticism=0)
    choices = {k: {} for k in totals}
    for _, _, _, text in records:
        hit = classify(text)
        if not hit:
            continue
        kind, matched = hit
        totals[kind] += 1
        # A continuous slice of the input only. Prefer a complete short clause to a keyword.
        for value in [*re.split(r'[，,。！？!?；;：:\n]', text), matched.strip('，。！! ,\n')]:
            value = value.strip()
            if (not 2 <= len(value) <= 22 or value not in text or
                    re.search(r'[“”「」‘’"…]|^\d|他妈|眼瞎|傻|有病|idiot|screwed', value, re.I) or
                    value.startswith(('如果', '比如', '他', '她')) or
                    value.endswith(('的原因', '因为', '所以'))):
                continue
            if (classify(value) or [''])[0] != kind:
                continue
            choices[kind][value] = min(len(value), 14) + int(len(value)>=6)*6
            break
    if not sum(totals.values()):
        return None
    samples = {key: sorted(items, key=items.get, reverse=True)[:3] for key, items in choices.items()}
    return dict(snapshot=digest(facts), asOf=facts['asOf'], count=facts['count'],
                totals=totals, samples=samples)
