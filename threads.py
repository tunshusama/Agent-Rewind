"""Evidence-bound project names and summaries for the CRT, with no free-form generation."""
import math,re
from collections import defaultdict

# Only these common nouns can become titles. No names or places are mined from free text.
SUBJECTS = {
    '文章':r'文章|专栏|博客|blog post|essay',
    '演示':r'幻灯片|演示[文示稿]|演讲|路演|slides?\b|presentation|powerpoint|\bpptx?\b',
    '插画':r'插画|插图|illustration',
    '界面':r'界面|页面布局|交互设计|interface|wireframe',
    '地图':r'地图|地理标记|\bmaps?\b|mapping',
    '调研':r'调研|用户研究|访谈|interviews?|survey',
    '字幕':r'字幕|双语字幕|subtitles?|captioning',
    '录音':r'录音|音频转写|语音转文字|recording|transcription',
    '短片':r'短片|分镜|视频剪辑|剪辑视频|剪片|storyboard|short film',
    '封面':r'封面|缩略图|thumbnail|cover art',
    '小程序':r'小程序|小组件|mini program|widgets?',
    '网页':r'网页|网站|站点|website|landing page|web page',
    '游戏':r'小游戏|游戏|关卡|gameplay|\bgames?\b',
    '表格':r'表格|工作表|电子表|excel|[.]xlsx|spreadsheet',
    '图表':r'图表|可视化|图例|数据看板|chart|visuali[sz]ation',
    '部署':r'部署|服务器|deploy|hosting',
    '程序测试':r'单元测试|测试用例|测试集|自动化测试|integration test|unit test|test case',
    '工作流':r'工作流|自动化流程|workflows?|automation',
    '数据库':r'数据库|数据表|sqlite|postgres|mysql|\bsql\b',
    '考试':r'复习|考前|备考|考试|样卷|\bexams?\b|test prep',
    '论文':r'论文|学术文献|research paper|thesis',
    '外语练习':r'口语|跟读|词汇|语法练习|听力练习|vocabulary|language practice|shadowing',
    '笔记':r'课堂笔记|读书笔记|收集笔记|整理笔记|笔记整理|lecture notes|class notes',
    '报告':r'报告|汇报|report(?![a-z])',
    '简报':r'简报|newsletter|周报|月报',
    '图书':r'读书|书单|书稿|图书|绘本|novel|books?',
    '照片':r'相册|照片|摄影|photograph|photo album',
    '旅行':r'旅行|旅行路线|游记|出游|行程安排|travel|itinerary',
    '厨房':r'食谱|菜谱|烹饪|烘焙|做菜|recipe|cooking',
    '运动':r'跑步|马拉松|健身|锻炼|骑行|运动计划|workout|training plan',
    '日程':r'日历|排期|日程|时间安排|calendar|schedule',
    '邮件':r'邮件|邮箱草稿|email|e-mail',
    '设计稿':r'配色|设计稿|品牌设计|设计方案|画稿|palette|branding',
    '动画':r'动效|动画|转场|animation|motion design',
    '机器人':r'机器人|robots?|chatbots?',
    '模型':r'模型|\bmodels?\b|\bllms?\b'
}
SUBJECTS={tag:re.compile(pattern,re.I) for tag,pattern in SUBJECTS.items()}
ACTIONS=[
 ('改', re.compile(r'调整|再.{0,3}试|修改|换成|改[一下成掉动]|优化|edit|revise|change|improve',re.I)),
 ('比较',re.compile(r'怎么选|比较|区别|更适合|哪[一种个]|对比|compare|which|versus',re.I)),
 ('问',re.compile(r'为什么|如何|怎么|能不能|可不可以|[?？]|how|why',re.I)),
 ('开始',re.compile(r'我想|我计划|我希望|我打算|开始|能否|做一个|i want|i plan',re.I))]
def actions(row):
    return {key for key,expr in ACTIONS if expr.search(row['text'])}

def arrange(rows,used):
    """Select non-repeating moments across distinct dates, rewarding concrete, recurring tasks."""
    groups=defaultdict(list)
    for row in rows:
        if row['index'] in used:continue
        row['action']=actions(row)
        for label,match in SUBJECTS.items():
            if match.search(row['text']):groups[label,True].append(row)
        for tag in row['tags']:groups[tag,False].append(row)
    def choose(pool):
        distinct={}
        for a in pool:
            if a['index'] in used:continue
            if a['day'] not in distinct or distinct[a['day']]['score']<a['score']:distinct[a['day']]=a
        sample=list(distinct.values())
        if len(sample)<3:return None
        a,b=sample[0],sample[-1]
        length=(b['day']-a['day']).days
        def middle(x):
            dist=abs((x['day']-a['day']).days/length-.5)
            novelty=x['action']-(a['action']|b['action'])
            return x['score']+int(bool(novelty))*1.3-dist*6
        mid=max(sample[1:-1],key=middle)
        selected=[a,mid,b]
        confidence=sum(x['score'] for x in selected)/3
        score=math.log2(len(sample))+math.log2(length)*.28+confidence*.69+min(3,len(set.union(*(x['action'] for x in selected))))*.42
        return selected,score
    items=[];ignored=set();dates=set()
    while len(items)<3:
        possible=[]
        for k,pool in groups.items():
            if k[0] in ignored:continue
            hit=choose(pool)
            if not hit:continue
            records,score=hit
            score+=3.9*int(k[1])-sum(r['day'] in dates for r in records)*.96
            possible.append((k,records,score))
        if not possible:break
        (name,concrete),chosen,_=max(possible,key=lambda x:x[2])
        ignored.add(name)
        # Avoid writing another page about the same set of questions under a wider heading.
        core={q['index'] for q in groups[(name,concrete)]}
        for (tag,is_specific),pool in groups.items():
            n=len(core.intersection(q['index'] for q in pool))
            if n and n/min(len(core),len(pool))>.76:ignored.add(tag)
        for q in chosen:used.add(q['index']);dates.add(q['day'])
        items.append(project_copy(name, pool=groups[(name,concrete)]))
    return items

# We only name a specific task if its words occur in the same subject group.
# An instruction is evidence of a request, never proof of delivery.
DETAILS = {
    '地图': '路线 起点 定位 坐标 离线 导览 距离 录音',
    '录音': '录制 剪辑 降噪 音量 试麦 转写 声音 回声',
    '文章': '标题 开头 结尾 大纲 措辞 例子 配图 排版',
    '界面': '入口 按钮 操作 配色 布局 导航 交互 字体',
    '短片': '脚本 分镜 转场 字幕 节奏 剪辑 配音',
    '插画': '线稿 配色 人物 背景 构图 光影',
    '网页': '布局 字体 配色 首页 导航 加载 交互 录音',
    '程序测试': '覆盖率 断言 数据集 测试用例 接口',
    '图表': '配色 图例 标签 坐标轴 对比 趋势 数据',
    '表格': '公式 统计 数据 清洗 排序 筛选 汇总',
    '小程序': '登录 跟读 评分 听力 练习 功能 页面',
    '游戏': '关卡 角色 剧情 操作 玩法 音效',
    '工作流': '自动化 部署 导出 同步 校验 触发',
    '模型': '训练 推理 效果 评测 速度 准确率',
    '论文': '选题 摘要 文献 研究方法 论点 引用',
    '报告': '数据 结论 结构 方法 图表 分析 文字',
    '旅行': '路线 交通 住宿 美食 行程 预算',
    '考试': '考点 错题 复习 练习 例题 公式',
    '字幕': '时间轴 断句 字体 校对 翻译 配色',
    '封面': '标题 排版 配色 人物 构图 背景',
    '部署': '配置 域名 日志 环境 服务 依赖',
    '数据库': '查询 表结构 迁移 备份 索引',
    '演示': '讲稿 结构 幻灯片 配图 排版 动画',
}
def project_copy(name, pool):
    words=[row['text'] for row in pool]
    out=[key for key in DETAILS.get(name,'').split() if any(key in s for s in words)]
    acts=set.union(*(row['action'] for row in pool))
    title={'地图':'地图设计','文章':'文章写作','录音':'音频录制','图表':'图表制作','界面':'界面设计',
           '网页':'网页制作','短片':'短片制作','演示':'演示文稿','游戏':'游戏设计','考试':'备考复习',
           '表格':'表格整理','工作流':'工作流设计','小程序':'小程序开发','报告':'报告撰写',
           '模型':'模型探索','字幕':'字幕制作','封面':'封面设计','旅行':'旅行规划'}.get(name,name)
    if name=='文章' and '标题' in out and '开头' in out:
        summary='从开头怎么写到标题怎么取，你都和 Agent 商量过。'
    elif name=='地图' and '路线' in out and '定位' in out:
        summary='你和 Agent 规划过路线，也排查过地图定位的问题。'
    elif name=='录音' and any(re.search('剪掉|剪辑|剪短|删掉|截取',s) for s in words):
        summary='你请 Agent 帮你剪录音，挑出想留下的声音。'
    elif len(out)>=2:
        focus='、'.join(out[:2])+'和'+out[2] if len(out)>=3 else '和'.join(out)
        summary=f'你和 Agent 一起讨论了{focus}。'
    elif out:
        summary=f'你几次请 Agent 帮忙，都提到了{out[0]}。' if sum(out[0] in s for s in words)>1 else f'讨论{name}时，你还提到了{out[0]}。'
    elif '改' in acts and '比较' in acts:
        summary='你和 Agent 比较过不同做法，也讨论过怎么改。'
    elif '改' in acts:
        summary=f'你和 Agent 讨论过{name}，还提出了修改意见。'
    elif '比较' in acts:
        summary=f'围绕{name}，你请 Agent 帮你比较不同做法。'
    else:
        summary=f'有 {len({s["day"] for s in pool})} 天，你和 Agent 聊到了{name}。'
    glyph='cut' if name in ('短片','字幕','动画','视频创作','封面') else 'talk' if name in ('录音','外语练习','语言学习') else 'check'
    return dict(tab=name,title=title,summary=summary,glyph=glyph)
