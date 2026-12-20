# -*- coding: utf-8 -*-
"""生成《个人职业生涯规划书》docx
格式（依作业要求）：
  标题：小二(18pt) 方正小标宋_GBK
  正文：3号(16pt) 仿宋_GB2312，行间距固定值30磅，首行缩进2字符
  章节标题：3号 方正黑体_GBK
输出：2026生态学-张一帆-26114015.docx
"""
import pathlib
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "2026生态学-张一帆-26114015.docx"

TITLE_FONT = "方正小标宋_GBK"
BODY_FONT = "仿宋_GB2312"
HEAD_FONT = "方正黑体_GBK"
TITLE_SIZE = 18   # 小二
BODY_SIZE = 16    # 3号
LINE = 30         # 行间距固定值30磅

# 配色：不用纯黑，标题/章节用安农深绿，正文用柔和深灰绿
BRAND = RGBColor(0x00, 0x65, 0x3E)     # 安农标准绿 #00653E
BODY_TEXT = RGBColor(0x1B, 0x6B, 0x43) # 正文绿 #1B6B43（一眼能看出是绿）
MUTED = RGBColor(0x4A, 0x80, 0x60)     # 页眉页脚浅绿
BORDER = 'A8CDB7'                      # 表格边框绿


def set_font(run, cn_font, size, bold=False, color=None):
    run.font.name = cn_font
    run.font.size = Pt(size)
    run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.get_or_add_rFonts()
    rfonts.set(qn("w:eastAsia"), cn_font)
    rfonts.set(qn("w:ascii"), cn_font)
    rfonts.set(qn("w:hAnsi"), cn_font)


def layout(p, first_indent=True, align=None, space_before=0, space_after=0):
    pf = p.paragraph_format
    pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    pf.line_spacing = Pt(LINE)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    if align is not None:
        pf.alignment = align
    ppr = p._p.get_or_add_pPr()
    ind = ppr.get_or_add_ind()
    if first_indent:
        ind.set(qn("w:firstLineChars"), "200")
        ind.set(qn("w:firstLine"), str(int(BODY_SIZE * 2 * 20)))
    else:
        ind.set(qn("w:firstLineChars"), "0")
        ind.set(qn("w:firstLine"), "0")


def add_title(doc, text):
    p = doc.add_paragraph()
    layout(p, first_indent=False, align=WD_ALIGN_PARAGRAPH.CENTER)
    r = p.add_run(text)
    set_font(r, TITLE_FONT, TITLE_SIZE, bold=False, color=BRAND)
    return p


def add_head(doc, text):
    p = doc.add_paragraph()
    layout(p, first_indent=True, space_before=14, space_after=6)
    r = p.add_run(text)
    set_font(r, HEAD_FONT, BODY_SIZE, bold=False, color=BRAND)
    return p


def add_subhead(doc, text):
    p = doc.add_paragraph()
    layout(p, first_indent=True, space_before=8, space_after=2)
    r = p.add_run(text)
    set_font(r, BODY_FONT, BODY_SIZE, bold=True, color=BRAND)
    return p


def add_body(doc, text):
    p = doc.add_paragraph()
    layout(p, first_indent=True, space_after=6)
    r = p.add_run(text)
    set_font(r, BODY_FONT, BODY_SIZE, color=BODY_TEXT)
    return p


def add_table(doc, rows, widths=None):
    t = doc.add_table(rows=len(rows), cols=len(rows[0]))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = OxmlElement(f'w:{edge}')
        el.set(qn('w:val'), 'single')
        el.set(qn('w:sz'), '4')
        el.set(qn('w:space'), '0')
        el.set(qn('w:color'), BORDER)
        borders.append(el)
    t._tbl.tblPr.append(borders)
    for i, row in enumerate(rows):
        for j, cell_text in enumerate(row):
            cell = t.cell(i, j)
            cell.text = ""
            p = cell.paragraphs[0]
            pf = p.paragraph_format
            pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
            pf.line_spacing = Pt(20)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if (i == 0 or j == 0) else WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(cell_text)
            set_font(r, BODY_FONT, 12, bold=(i == 0), color=BRAND if i == 0 else BODY_TEXT)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            if i == 0:
                shd = OxmlElement('w:shd')
                shd.set(qn('w:val'), 'clear')
                shd.set(qn('w:color'), 'auto')
                shd.set(qn('w:fill'), 'F2F2F2')
                cell._tc.get_or_add_tcPr().append(shd)
    return t


def add_signature(doc, name, sid, major):
    p = doc.add_paragraph()
    layout(p, first_indent=False, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=12)
    r = p.add_run(f"姓名：{name}    学号：{sid}    专业：{major}")
    set_font(r, BODY_FONT, 12, color=BRAND)
    ppr = p._p.get_or_add_pPr()
    pbdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '6')
    bottom.set(qn('w:space'), '6')
    bottom.set(qn('w:color'), '00653E')
    pbdr.append(bottom)
    ppr.append(pbdr)
    return p


def setup_header_footer(doc):
    sec = doc.sections[0]
    hp = sec.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = hp.add_run("大学生职业发展与就业指导课程期末作业")
    set_font(hr, BODY_FONT, 9, color=MUTED)
    ppr = hp._p.get_or_add_pPr()
    pbdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '4')
    bottom.set(qn('w:space'), '1')
    bottom.set(qn('w:color'), '00653E')
    pbdr.append(bottom)
    ppr.append(pbdr)
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r0 = fp.add_run("— ")
    set_font(r0, BODY_FONT, 9, color=MUTED)
    fld = fp.add_run()
    b = OxmlElement('w:fldChar'); b.set(qn('w:fldCharType'), 'begin')
    it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve'); it.text = ' PAGE '
    e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), 'end')
    for el in (b, it, e):
        fld._r.append(el)
    set_font(fld, BODY_FONT, 9, color=MUTED)
    r1 = fp.add_run(" —")
    set_font(r1, BODY_FONT, 9, color=MUTED)


doc = Document()
sec = doc.sections[0]
sec.top_margin = Pt(72)
sec.bottom_margin = Pt(72)
sec.left_margin = Pt(90)
sec.right_margin = Pt(90)

# ── 标题 ──
add_title(doc, "个人职业生涯规划书")
add_signature(doc, "张一帆", "26114015", "生态学")

# ── 前言 ──
add_head(doc, "前言")
add_body(doc, "凡事预则立，不预则废。站在大学生活的新起点上，我逐渐意识到：大学四年不是被动接受知识的四年，而是主动寻找方向、积累能力、塑造自我的四年。所学专业为生态学，这是一门研究生物与环境相互关系、关乎生态文明建设与人类可持续发展的基础学科。在“双碳”目标、生物多样性保护、山水林田湖草沙一体化治理成为国家战略的今天，生态学正从传统的野外调查与实验室研究，快速走向与信息技术、人工智能深度融合的新阶段。")
add_body(doc, "机遇总是留给有准备的人。在过去的学习与实践中，我一方面扎实学习生态学专业基础，另一方面主动拓展数字技术能力，尝试用编程与大模型解决真实问题——例如自主设计并开发了一款面向校园的信息主动预警智能体“知时”，从数据采集、大模型理解到智能匹配与推送，完整走通了一条技术链路。这段经历让我真切体会到：专业背景与数字技能的结合，能够产生“1+1大于2”的价值，也让我更加明确了自己的职业志趣所在。")
add_body(doc, "基于此，我写下这份规划书，从自我认知、职业环境、职业定位、实施计划、评估调整五个方面系统梳理自己的职业方向，为大学生活确立清晰的目标与可执行的路径。规划不是一成不变的答案，而是不断校准的罗盘；我愿意在实践中检验它、修正它，最终把它变成脚踏实地的行动。")

# ── 一、自我认知 ──
add_head(doc, "一、自我认知")
add_subhead(doc, "（一）职业兴趣")
add_body(doc, "结合霍兰德职业兴趣理论自评，我的兴趣类型偏向研究型（I）与现实型（R），并兼具一定的社会型（S）倾向。我喜欢探究事物背后的规律，愿意沉下心来阅读文献、分析数据；同时不满足于纸上谈兵，更愿意动手把想法做出来、跑起来、用得上。在“知时”项目中，我从问题定义、方案设计到编码实现、测试迭代全程参与，正是这种“研究+实践”兴趣的集中体现。我关心技术能否真正解决身边人的实际困难，这也让我对“用技术回应社会需求”抱有持续热情。")

add_subhead(doc, "（二）职业能力")
add_body(doc, "专业能力方面，我系统学习生态学、普通生物学、环境科学、生态统计等课程，奠定了较扎实的专业基础，具备阅读专业文献、开展调查研究与数据分析的基本能力。数字技能方面，我掌握Python、JavaScript等编程语言，熟悉数据处理、网页与小程序开发，并初步具备大模型应用开发与提示词设计经验。通用能力方面，我有较强的自主学习与问题解决能力，能够把一个模糊的问题拆解为可执行的步骤，习惯于“发现问题—设计流程—验证结果—复盘改进”的闭环。当然，我在项目管理和公开表达方面仍有提升空间，这也是后续重点补强的方向。")

add_subhead(doc, "（三）性格特质")
add_body(doc, "我性格沉稳、有耐心，做事注重逻辑与条理，愿意为达成目标长期投入；面对复杂问题时，倾向于先厘清结构再逐步推进，而非凭直觉仓促决定。我重视承诺、责任心较强，一旦承担任务就会尽力做到有始有终。同时，我也能认识到自己的短板：有时过于追求细节与完备，导致推进节奏偏慢；在陌生场合主动表达观点的意愿还需加强。对此，我有意识地在团队项目与课堂展示中锻炼自己，让严谨与开放并行。")

add_subhead(doc, "（四）价值观")
add_body(doc, "我认同“学以致用、知行合一”的价值取向，希望所学不局限于试卷与分数，而能回应真实世界的问题。生态学本身承载着人与自然和谐共生的命题，我愿意把个人发展融入生态文明建设的大背景之中，追求社会价值与个人成长的统一。我尤为看重工作的意义感——做一件事，既要能做、做好，更要值得做。")

add_subhead(doc, "（五）自我认知小结")
add_body(doc, "综合来看，我具备生态学专业背景与初步的数字技术能力，兴趣偏研究与实践结合，性格沉稳专注，价值观强调学以致用。这样的组合，使我在“生态+数字技术”的交叉方向上具有比较优势；而表达能力、项目管理能力与国际视野，则是接下来需要有针对性补强的部分。")

# ── 二、职业环境分析 ──
add_head(doc, "二、职业环境分析")
add_subhead(doc, "（一）宏观环境分析")
add_body(doc, "当前，我国生态文明建设进入以降碳为重点战略方向、推动减污降碳协同增效的新阶段。碳达峰碳中和目标、生物多样性保护重大工程、生态保护红线制度、山水林田湖草沙一体化保护修复等相继推进，社会对生态学人才的需求从数量扩张转向质量提升。与此同时，数字经济上升为国家战略，人工智能、大数据、遥感与GIS技术加速向传统行业渗透。政策与技术的双轮驱动，为生态学专业毕业生打开了更广阔的空间。")

add_subhead(doc, "（二）行业环境分析")
add_body(doc, "生态环保行业正经历深刻的数字化转型。传统的资源调查与环境监测，逐步被卫星遥感、无人机、物联网传感器与智能算法所重塑；生态环境大数据平台、智慧环保系统、碳资产管理与生态产品价值核算等新兴领域快速兴起。行业需要的不再只是掌握单一专业知识的毕业生，而是既懂生态规律、又能运用数字工具的复合型人才。这种趋势与我的能力结构高度契合，也坚定了我走交叉融合路线的信心。")

add_subhead(doc, "（三）目标职业分析")
add_body(doc, "我将目标职业聚焦于生态环境信息化与智慧环保方向，典型岗位包括：生态环境监测与评估技术人员、生态修复与规划技术人员、环保信息化产品经理或数据分析岗、遥感与GIS应用开发岗等。这类岗位要求从业者具备生态学专业基础、数据处理能力、一定的编程与系统思维，并能理解业务需求、给出可落地的技术解决方案。从能力要求看，它恰好处于我的专业优势与技能优势的交汇点。")

add_subhead(doc, "（四）地域环境分析")
add_body(doc, "安徽地处长三角一体化发展战略腹地，合肥是综合性国家科学中心，在生态环境监测、量子与人工智能、新能源汽车等领域布局密集；巢湖流域治理、长江大保护等重大生态工程持续推进，为生态与环境方向的人才提供了丰富的实践场景与就业机会。立足安徽、辐射长三角，是我职业发展的现实基点。")

# ── 三、职业定位 ──
add_head(doc, "三、职业定位")
add_subhead(doc, "（一）SWOT分析")
add_table(doc, [
    ["维度", "分析要点"],
    ["优势 S", "生态学专业基础扎实；具备Python、小程序与大模型应用开发能力；有完整项目实践经历；学习能力强、责任心重。"],
    ["劣势 W", "项目管理与公开表达能力有待提升；国际视野与外语应用水平需加强；工程经验尚属初步。"],
    ["机会 O", "生态文明建设与“双碳”战略持续推进；生态环保行业数字化转型加速；复合型人才缺口明显；区域发展机遇良好。"],
    ["威胁 T", "跨学科竞争激烈；技术迭代快、需持续学习；就业市场对实践经验要求提高。"],
])
add_body(doc, "")

add_subhead(doc, "（二）职业目标")
add_body(doc, "总体目标：成为“懂生态、通数据、能落地”的复合型专业人才，在生态环境信息化与智慧环保领域长期深耕，用技术为生态保护与可持续发展贡献力量。")
add_body(doc, "短期目标（本科阶段）：夯实生态学专业基础，保持良好学业成绩；系统提升数据分析、编程与遥感GIS技能；参与一到两项有分量的科研或竞赛项目，积累可展示的成果；通过英语四级并争取六级；明确考研或就业的具体方向。")
add_body(doc, "中期目标（毕业后一至三年）：若选择深造，考取生态学、资源与环境或环境科学与工程方向研究生，聚焦生态信息化、生态环境大数据等研究方向；若选择就业，进入环保科技企业、生态环境监测机构或相关事业单位，从技术与数据分析岗位做起，成长为能独立承担任务的业务骨干。")
add_body(doc, "长期目标（毕业后三至十年）：在细分领域形成自己的专业积累与核心竞争力，能够主导项目、整合资源，逐步从技术执行走向技术负责或项目管理角色，实现个人价值与社会价值的统一。")

add_subhead(doc, "（三）职业路径")
add_body(doc, "主路径：本科夯实基础与技能 → 考研深造（生态信息化/智慧环保方向）→ 进入科研机构、环保科技企业或政府相关平台 → 成长为领域内复合型骨干。备选路径：本科毕业后直接就业，在真实岗位中积累经验，再以在职方式继续深造；此外保留考取选调生、事业单位相关岗位的可能性，以服务公共生态治理。")

# ── 四、实施计划 ──
add_head(doc, "四、实施计划")
add_subhead(doc, "（一）大学阶段：打基础、练本领")
add_body(doc, "学业上，认真修读生态学、环境科学、生态统计、遥感与GIS等核心课程，做到学懂吃透，争取每学期成绩稳步提升。技能上，坚持每周固定时间练习编程与数据处理，围绕真实问题完成两到三个可展示的小项目；系统学习遥感与GIS工具，争取拿到相关技能认证。实践上，积极参与导师课题、学科竞赛与志愿服务，在团队中承担明确职责；主动寻找生态环境相关的实习机会，了解行业真实运作。素质上，通过课堂展示与社团活动锻炼表达能力，坚持英语学习。")

add_subhead(doc, "（二）毕业后一至三年：定方向、强实战")
add_body(doc, "若继续深造，认真准备研究生入学考试，入学后尽快进入课题组的实际研究，围绕生态环境信息化方向完成高质量研究任务，并在学术训练中提升问题意识与规范表达能力。若直接就业，以“先入行、再深耕”为原则，选择与目标方向对口的技术或数据分析岗位，在工作中补齐工程能力与行业认知，同时保持英语与前沿技术的持续学习。")

add_subhead(doc, "（三）中长期发展：成骨干、有担当")
add_body(doc, "工作三到五年后，应力求从“完成任务”转向“定义问题”，主动承担更复杂的项目，形成可复用的方法论与行业理解；根据发展情况选择技术专家路线或技术管理路线，并持续关注政策与技术前沿，保持职业生命力。")

add_subhead(doc, "（四）计划一览表")
add_table(doc, [
    ["阶段", "重点任务", "衡量标准"],
    ["本科阶段", "学好核心课程；提升编程、数据分析与GIS技能；参与科研/竞赛；通过英语四六级", "成绩稳步提升；完成2—3个项目；取得相应证书"],
    ["毕业1—3年", "考研深造或直接就业；在目标方向积累实战经验；补齐工程与表达能力", "进入理想院校或岗位；能独立承担任务"],
    ["毕业3—10年", "深耕细分领域；主导项目；形成核心竞争力", "成为技术骨干或项目负责人"],
])
add_body(doc, "")

# ── 五、评估调整 ──
add_head(doc, "五、评估调整")
add_subhead(doc, "（一）评估内容与方法")
add_body(doc, "规划的有效性取决于能否坚持执行，更取决于能否及时校准。我将以学期为周期进行小评估、以学年为周期进行大评估，重点检视三方面：一是目标完成情况，包括学业成绩、技能掌握、项目成果与证书获取；二是方向适配程度，即当前路径是否与兴趣、能力和行业变化相符；三是执行质量，包括时间管理、执行效率与身心健康状态。评估方式上，结合结果对照（是否达成预设标准）与过程复盘（哪些做法有效、哪些需要改进），必要时听取老师、家人与同学的意见，避免自我认知的盲区。")

add_subhead(doc, "（二）备选方案")
add_body(doc, "为避免路径单一带来的风险，我预设两条备选方案。方案一（考研为主）：若本科阶段科研兴趣浓厚、学业成绩达标，则全力备考研究生，走“深造—科研/技术”路线。方案二（就业为主）：若考研未果或更希望尽早进入实践，则先在生态环境相关行业就业，积累经验后再以在职方式深造。两条方案共享同一能力底座——专业基础与数字技能，因此无论走向哪条路，前期的努力都不会浪费。")

add_subhead(doc, "（三）调整原则")
add_body(doc, "调整遵循三项原则：一是目标相对稳定、路径灵活可变，大方向不轻易动摇，具体做法可随实际情况优化；二是尊重客观反馈，当评估结果持续显示某条路径不适配时，敢于及时切换；三是保持积极心态，把变化视为成长的机会而非失败的证明。")

# ── 结语 ──
add_head(doc, "结语")
add_body(doc, "规划的意义，不在于把未来写得多确定，而在于让当下的每一步都走得清楚。我清楚地知道，从一份规划书到真正的职业成就之间，隔着无数个需要认真对待的日子：一堂课、一次实验、一段代码、一场面试。我愿意以严谨的态度打磨专业能力，以开放的心态拥抱技术变化，以务实的行动靠近既定目标。")
add_body(doc, "生态学教会我观察与理解自然的复杂系统，而信息技术给了我参与塑造这个系统的工具。我期待在未来，能把二者结合起来，做一名有专业深度、有技术能力、有社会责任感的生态学人。路虽远，行则将至；事虽难，做则必成。这份规划书，既是承诺，也是起点。")

setup_header_footer(doc)
doc.save(OUT)
print("SAVED =", OUT)
print("SIZE =", OUT.stat().st_size, "bytes")
