"""Conservative praise and criticism cues on authorized user inputs only."""
import re
from story import digest

skip=re.compile(r'台词|转述|别人说|如果你|举例|翻译|扮演|他说|她说|原文是|引用|歌词|小说|假如|假设|粉丝说|观众说|我自己写|我写的|我做的|人家做|我自己的|我做得|我写得|我自己|人家|不够好不好|好不好|好看吗|你觉得.{0,8}(?:吗|么)|例如|比如|你是一个|respond to|translate|for example',re.I)
praise_req=re.compile(r'(?:^|[，,。！？!?\s])(?:请|帮我|麻烦|能否|能不能|可以帮我|麻烦帮我|想要|希望|需要|要求|务必|必须|尽量).{0,20}(?:做|改|写|画|弄|调|变|更|变得|输出|生成|保持|写一封|写封|发一封|回一封)|(?:需要|想要|希望|求|找|给我)一个?.{0,8}(?:棒|好|不错|赞|漂亮|好看|清晰|明白|舒服|惊艳|靠谱|给力|专业|好用|完美)|(?:写|发|回|起草|润色).{0,10}(?:感谢信|致谢|邮件|回复|文案|消息|开场白)|(?:如果|要是|假如|等).{0,12}(?:不错|很好|满意|完美|跑通|搞定|好用)|(?:怎么|如何).{0,10}(?:更好|更清晰|更舒服|更好看|更漂亮)',re.I)
praise=re.compile(
    r'(?:^|[，,。！？!?\s])(?:哇[塞噻]?[，,！! ]*|哎呀[，,！! ]*|哈哈+[，,！! ]*)?(?:'
    r'太棒了?|真棒|非常棒|很棒|好棒|超级?棒|太厉害了?|真厉害|好厉害|非常厉害|太强了?|好强啊?|真强|超强|'
    r'牛逼|牛啊|太牛了?|真牛|好牛|绝了|太绝了|神了|太神了|太赞了?|真赞|好赞|很赞|赞[！!]*|'
    r'很好|不错|真不错|很不错|挺不错|非常不错|太好了|完美(?:解决|收官|落地|实现)?|很好看|太好看了?|真好看|漂亮|太漂亮了?|'
    r'惊艳|太惊艳了?|很惊艳|一步到位|对味了?|太懂我了?|很懂我|靠谱|很靠谱|非常靠谱|太靠谱了?|'
    r'给力|太给力了?|很给力|爱了|太爱了|很喜欢|超喜欢|太喜欢了?|帮大忙了?|帮了大忙|救大命了?|'
    r'辛苦了?|非常感谢|太感谢了?|十分感谢|多谢|谢谢你?|挺好用的?|很好用|太好用了?|非常好用|真好用|'
    r'终于(?:跑通|对了|通了|对味|好了|成功)了?'
    r')(?:[，,。！!~～啊呀呢啦呗 ,\n]|$)|'
    r'(?:做|改|写|画|剪|生成|处理|完成|总结|回答|讲|说|分析|整理|设计|排版|优化|解释)[得的](?:也|都)?(?:非常|特别|太|真|很|挺|蛮|超级?|好|相当)+(?:棒|好(?!像|多|吗|奇|难|烦|累|慢|卡)|不错|赞|漂亮|好看|到位|精彩|清楚|清晰|明白|满意|舒服|顺滑|丝滑|专业|惊艳|优雅|干净)|'
    r'(?:你|这|这版|这次|这个|这个版本|现在|效果|结果|界面|布局|画面|排版|代码|方案|回答|解释|总结).{0,12}(?:非常棒|特别好|非常好|真不错|很不错|挺不错|太厉害|真厉害|太强了?|太牛了?|太赞了?|很赞|很满意|非常满意|超乎我的预料|超出我的预期|很惊艳|太惊艳|非常惊艳|很好看|太好看|非常好看|很漂亮|太漂亮|很舒服|非常舒服|很顺滑|很丝滑|很清晰|非常清晰|很明白|很喜欢|超喜欢|很好用|非常好用|很靠谱|非常靠谱|太懂我|对味了|一步到位|很好[，,。！!])|'
    r'(?:非常|特别|超级?)(?:棒|赞|惊艳|靠谱|给力|清晰|舒服|好看|漂亮|满意|好用|厉害)[，,。！!啊呀]?|'
    r'(?:了|啊|对齐了|跑通了|搞定了)[，,。]很好(?:[ ，,。！!]|$)|'
    r'\b(?:great job|well done|nicely done|nice work|excellent(?: work| job)?|looks? (?:great|awesome|amazing|clean|good|fantastic|perfect)|'
    r'you nailed it|nailed it|great work|awesome|brilliant|spot on|love (?:this|it)|'
    r'(?:super|very|so|really) (?:helpful|clean|nice|good|clear)|works? (?:great|perfectly|like a charm)|'
    r'thank(?:s| you)(?: so much| a lot)?(?=[!,. ]|$))\b',
    re.I
)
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
    if pos and (praise_req.search(t) or re.search(r'不是很好|不太好|不好用|不好看|不够好|不够清晰|不太清晰|不太舒服|并不|不满意|并没有|没做得|不觉得|不靠谱|不赞|不喜欢|没用|还是不行|但是|不过|可惜|就是有点',t)):pos=None
    if pos and re.search(r"\b(?:not|no|never|wasn.t|isn.t|doesn.t|didn.t)\b.{0,18}(?:great|well done|excellent|nice|awesome|helpful|clean|perfect|good|work)|\b(?:but|however)\b",t,re.I):pos=None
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
