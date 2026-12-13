// Referências bibliográficas usadas nas variáveis e nas regras.
// As chaves curtas aparecem em `fontes` de cada variável e de cada termo.

export const FONTES: Record<string, string> = {
  guyton: 'Hall JE, Hall ME. Guyton & Hall Textbook of Medical Physiology, 14ª ed. Elsevier, 2020.',
  williams: 'Melmed S, Auchus RJ, Goldfine AB, et al. Williams Textbook of Endocrinology, 14ª ed. Elsevier, 2020.',
  greenspan: "Gardner DG, Shoback D. Greenspan's Basic & Clinical Endocrinology, 10ª ed. McGraw-Hill, 2018.",
  tietz: 'Rifai N, et al. Tietz Textbook of Laboratory Medicine, 7ª ed. Elsevier, 2022 (faixas de referência).',
  stricker2006:
    'Stricker R, et al. Establishment of detailed reference values for LH, FSH, estradiol and progesterone during the menstrual cycle. Clin Chem Lab Med 2006;44(7):883-887.',
  hac2018:
    'Speiser PW, et al. Congenital Adrenal Hyperplasia Due to Steroid 21-Hydroxylase Deficiency: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2018;103(11):4043-4088.',
  krone2009:
    'Krone N, Arlt W. Genetics of congenital adrenal hyperplasia. Best Pract Res Clin Endocrinol Metab 2009;23(2):181-192 (relação genótipo, atividade enzimática e fenótipo).',
  merke2000:
    'Merke DP, et al. Adrenomedullary dysplasia and hypofunction in patients with classic 21-hydroxylase deficiency. N Engl J Med 2000;343:1362-1368.',
  quinkler2002:
    'Quinkler M, et al. Agonistic and antagonistic properties of progesterone metabolites at the human mineralocorticoid receptor. Eur J Endocrinol 2002;146:789-799.',
  addison2016:
    'Bornstein SR, et al. Diagnosis and Treatment of Primary Adrenal Insufficiency: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2016;101(2):364-389.',
  crise2019: 'Rushworth RL, Torpy DJ, Falhammar H. Adrenal Crisis. N Engl J Med 2019;381:852-861.',
  sickday2020:
    'Simpson H, et al. Guidance for the prevention and emergency management of adult patients with adrenal insufficiency. Clin Med 2020;20(4):371-378.',
  cushing2008:
    "Nieman LK, et al. The Diagnosis of Cushing's Syndrome: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2008;93(5):1526-1540.",
  boonen2013: 'Boonen E, et al. Reduced cortisol metabolism during critical illness. N Engl J Med 2013;368:1477-1488.',
  ata2014: 'Jonklaas J, et al. Guidelines for the Treatment of Hypothyroidism (American Thyroid Association). Thyroid 2014;24(12):1670-1751.',
  ata2016: 'Ross DS, et al. 2016 American Thyroid Association Guidelines for Hyperthyroidism. Thyroid 2016;26(10):1343-1421.',
  klein2007: 'Klein I, Danzi S. Thyroid disease and the heart. Circulation 2007;116:1725-1735.',
  iodo2015: 'Zimmermann MB, Boelaert K. Iodine deficiency and thyroid disorders. Lancet Diabetes Endocrinol 2015;3(4):286-295.',
  prl2011:
    'Melmed S, et al. Diagnosis and Treatment of Hyperprolactinemia: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2011;96(2):273-288.',
  sonigo2012:
    'Sonigo C, et al. Hyperprolactinemia-induced ovarian acyclicity is reversed by kisspeptin administration. J Clin Invest 2012;122(10):3791-3795.',
  amenorreia2017:
    'Gordon CM, et al. Functional Hypothalamic Amenorrhea: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2017;102(5):1413-1439.',
  loucks2003:
    'Loucks AB, Thuma JR. Luteinizing hormone pulsatility is disrupted at a threshold of energy availability in regularly menstruating women. J Clin Endocrinol Metab 2003;88(1):297-311.',
  reds2023:
    'Mountjoy M, et al. 2023 International Olympic Committee consensus statement on Relative Energy Deficiency in Sport (REDs). Br J Sports Med 2023;57:1073-1097.',
  welt2004: 'Welt CK, et al. Recombinant human leptin in women with hypothalamic amenorrhea. N Engl J Med 2004;351:987-997.',
  sop2023:
    'Teede HJ, et al. Recommendations from the 2023 International Evidence-based Guideline for the Assessment and Management of Polycystic Ovary Syndrome. J Clin Endocrinol Metab 2023;108(10):2447-2469.',
  dunaif2012:
    'Diamanti-Kandarakis E, Dunaif A. Insulin resistance and the polycystic ovary syndrome revisited. Endocr Rev 2012;33(6):981-1030.',
  ada2025: 'American Diabetes Association. Standards of Care in Diabetes—2025. Diabetes Care 2025;48(Suppl 1).',
  sbd2024: 'Sociedade Brasileira de Diabetes. Diretriz Oficial da SBD, 2024.',
  brams2006:
    'Geloneze B, et al. HOMA1-IR and HOMA2-IR indexes in identifying insulin resistance and metabolic syndrome: Brazilian Metabolic Syndrome Study (BRAMS). Arq Bras Endocrinol Metab 2009;53(2):281-287.',
  spiegel1999: 'Spiegel K, Leproult R, Van Cauter E. Impact of sleep debt on metabolic and endocrine function. Lancet 1999;354:1435-1439.',
  spiegel2004:
    'Spiegel K, et al. Sleep curtailment in healthy young men is associated with decreased leptin levels, elevated ghrelin levels, and increased hunger and appetite. Ann Intern Med 2004;141:846-850.',
  vancauter2000:
    'Van Cauter E, Leproult R, Plat L. Age-related changes in slow wave sleep and REM sleep and relationship with growth hormone and cortisol levels in healthy men. JAMA 2000;284:861-868.',
  hartman1992:
    'Hartman ML, et al. Augmented growth hormone secretory burst frequency and amplitude mediate enhanced GH secretion during a two-day fast in normal men. J Clin Endocrinol Metab 1992;74:757-765.',
  weissberger1991:
    'Weissberger AJ, Ho KK, Lazarus L. Contrasting effects of oral and transdermal routes of estrogen replacement therapy on 24-hour growth hormone secretion, IGF-I and GH-binding protein. J Clin Endocrinol Metab 1991;72:374-381.',
  chang2015:
    'Chang AM, et al. Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness. PNAS 2015;112(4):1232-1237.',
  gooley2011:
    'Gooley JJ, et al. Exposure to room light before bedtime suppresses melatonin onset and shortens melatonin duration in humans. J Clin Endocrinol Metab 2011;96(3):E463-E472.',
  vitd2011:
    'Holick MF, et al. Evaluation, Treatment, and Prevention of Vitamin D Deficiency: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2011;96(7):1911-1930.',
  vitd2024:
    'Demay MB, et al. Vitamin D for the Prevention of Disease: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2024;109(8):1907-1947.',
  wortsman2000: 'Wortsman J, et al. Decreased bioavailability of vitamin D in obesity. Am J Clin Nutr 2000;72:690-693.',
  hpt2022:
    'Bilezikian JP, et al. Evaluation and Management of Primary Hyperparathyroidism: Summary Statement and Guidelines from the Fifth International Workshop. J Bone Miner Res 2022;37(11):2293-2314.',
  hipopara2022:
    'Khan AA, et al. Management of Hypoparathyroidism: The Second International Workshop. J Bone Miner Res 2022;37(12):2568-2585.',
  aldo2016:
    'Funder JW, et al. The Management of Primary Aldosteronism: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab 2016;101(5):1889-1916.',
  graudal2020:
    'Graudal NA, Hubeck-Graudal T, Jürgens G. Effects of low sodium diet versus high sodium diet on blood pressure, renin, aldosterone, catecholamines, cholesterol, and triglyceride. Cochrane Database Syst Rev 2020;12:CD004022.',
  he2013: 'He FJ, Li J, MacGregor GA. Effect of longer term modest salt reduction on blood pressure. BMJ 2013;346:f1325.',
  chidambaram2002:
    'Chidambaram M, et al. Variation in the renin angiotensin system throughout the normal menstrual cycle. J Am Soc Nephrol 2002;13:446-452.',
  verbalis2013:
    'Verbalis JG, et al. Diagnosis, evaluation, and treatment of hyponatremia: expert panel recommendations. Am J Med 2013;126(10 Suppl 1):S1-42.',
  oelkers1989:
    'Oelkers W. Hyponatremia and inappropriate secretion of vasopressin (antidiuretic hormone) in patients with hypopituitarism. N Engl J Med 1989;321:492-496.',
  christcrain2019: 'Christ-Crain M, et al. Diabetes insipidus. Nat Rev Dis Primers 2019;5:54.',
  hipertensao2020:
    'Barroso WKS, et al. Diretrizes Brasileiras de Hipertensão Arterial – 2020. Arq Bras Cardiol 2021;116(3):516-658.',
  roerecke2017:
    'Roerecke M, et al. The effect of a reduction in alcohol consumption on blood pressure: a systematic review and meta-analysis. Lancet Public Health 2017;2(2):e108-e120.',
  who2024ferritina: 'World Health Organization. Guideline on use of ferritin concentrations to assess iron status in individuals and populations. Geneva: WHO, 2020.',
  who2024hb: 'World Health Organization. Guideline on haemoglobin cutoffs to define anaemia in individuals and populations. Geneva: WHO, 2024.',
  figo2018:
    'Munro MG, et al. The two FIGO systems for normal and abnormal uterine bleeding symptoms and classification of causes of abnormal uterine bleeding in the reproductive years: 2018 revisions. Int J Gynaecol Obstet 2018;143:393-408.',
  zimmerman2014:
    'Zimmerman Y, et al. The effect of combined oral contraception on testosterone levels in healthy women: a systematic review and meta-analysis. Hum Reprod Update 2014;20(1):76-105.',
  qureshi2007:
    'Qureshi AC, et al. The influence of the route of oestrogen administration on serum levels of cortisol-binding globulin and total cortisol. Clin Endocrinol 2007;66:632-635.',
  bornstein1995: "Bornstein SR, et al. Plasma catecholamines in patients with Addison's disease. Clin Endocrinol 1995;42:215-218.",
  sbem: 'Sociedade Brasileira de Endocrinologia e Metabologia (SBEM): posicionamentos e diretrizes.',
  who2012iodo: 'WHO, UNICEF, ICCIDD. Assessment of iodine deficiency disorders and monitoring their elimination, 3ª ed. 2007.',
  efsa2015cafeina: 'EFSA Panel on Dietetic Products, Nutrition and Allergies. Scientific Opinion on the safety of caffeine. EFSA J 2015;13(5):4102.',
  who2020atividade: 'World Health Organization. Guidelines on physical activity and sedentary behaviour. Geneva: WHO, 2020.',
  iom2011calcio: 'Institute of Medicine. Dietary Reference Intakes for Calcium and Vitamin D. Washington: National Academies Press, 2011.',
  who2012sal: 'World Health Organization. Guideline: Sodium intake for adults and children. Geneva: WHO, 2012.',
  buxton2010:
    'Buxton OM, et al. Sleep restriction for 1 week reduces insulin sensitivity in healthy men. Diabetes 2010;59:2126-2133.',
  modelo:
    'Simplificação do próprio modelo: a direção segue a fisiologia, mas a intensidade é uma estimativa semiquantitativa.',
};

export const fonte = (chave: string) => FONTES[chave] ?? chave;
