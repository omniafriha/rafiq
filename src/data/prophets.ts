// Stories of the Prophets, told only through the Quran's own passages, in the order they unfold.
// Each passage is a verse range in the Madani mushaf; the app shows the verses themselves plus a verified tafsir.
// No invented dialogue or events: anything outside the Quran text is left out on purpose.
export interface Passage { s: number; from: number; to: number; title: string }
export interface Prophet { id: string; name: string; keys: string[]; surahs: number[]; passages: Passage[] }

export const PROPHETS: Prophet[] = [
  { id: 'adam', name: 'آدم', keys: ['ادم'], surahs: [], passages: [
    { s: 2, from: 30, to: 39, title: 'خلق آدم واستخلافه في الأرض' },
    { s: 7, from: 11, to: 25, title: 'سجود الملائكة وإباء إبليس' },
    { s: 20, from: 115, to: 123, title: 'النسيان والتوبة' },
  ] },
  { id: 'idris', name: 'إدريس', keys: ['ادريس'], surahs: [], passages: [
    { s: 19, from: 56, to: 57, title: 'صدّيق نبي رفعه الله مكانًا عليًا' },
    { s: 21, from: 85, to: 86, title: 'من الصابرين' },
  ] },
  { id: 'nuh', name: 'نوح', keys: ['نوح'], surahs: [71], passages: [
    { s: 71, from: 1, to: 28, title: 'دعوته لقومه ليلًا ونهارًا' },
    { s: 11, from: 25, to: 49, title: 'السفينة والطوفان' },
  ] },
  { id: 'hud', name: 'هود', keys: ['هود'], surahs: [11], passages: [
    { s: 11, from: 50, to: 60, title: 'دعوة عاد' },
    { s: 26, from: 123, to: 140, title: 'تذكيره لقومه بنعم الله' },
    { s: 46, from: 21, to: 26, title: 'الريح العقيم' },
  ] },
  { id: 'salih', name: 'صالح', keys: ['صلح', 'صالح'], surahs: [], passages: [
    { s: 11, from: 61, to: 68, title: 'دعوة ثمود' },
    { s: 26, from: 141, to: 159, title: 'الناقة آية' },
  ] },
  { id: 'ibrahim', name: 'إبراهيم', keys: ['ابرهم', 'ابرهيم'], surahs: [14], passages: [
    { s: 6, from: 74, to: 83, title: 'التأمل في الكواكب والقمر والشمس' },
    { s: 21, from: 51, to: 73, title: 'تحطيم الأصنام والنار بردًا وسلامًا' },
    { s: 11, from: 69, to: 76, title: 'بشارة الملائكة بإسحاق' },
    { s: 37, from: 83, to: 113, title: 'الهجرة والابتلاء والفداء' },
    { s: 2, from: 124, to: 133, title: 'بناء البيت والدعاء' },
    { s: 14, from: 35, to: 41, title: 'دعاء إبراهيم' },
  ] },
  { id: 'lut', name: 'لوط', keys: ['لوط'], surahs: [], passages: [
    { s: 11, from: 77, to: 83, title: 'ضيوف لوط' },
    { s: 26, from: 160, to: 175, title: 'نصحه لقومه' },
  ] },
  { id: 'ismail', name: 'إسماعيل', keys: ['اسمعيل', 'اسماعيل'], surahs: [], passages: [
    { s: 19, from: 54, to: 55, title: 'صادق الوعد' },
    { s: 2, from: 127, to: 129, title: 'مع أبيه يرفعان القواعد من البيت' },
  ] },
  { id: 'yusuf', name: 'يوسف', keys: ['يوسف'], surahs: [12], passages: [
    { s: 12, from: 4, to: 6, title: 'الرؤيا' },
    { s: 12, from: 7, to: 20, title: 'إخوته والجُب' },
    { s: 12, from: 21, to: 34, title: 'في بيت العزيز' },
    { s: 12, from: 35, to: 42, title: 'السجن وتعبير الرؤى' },
    { s: 12, from: 43, to: 57, title: 'رؤيا الملك والتمكين' },
    { s: 12, from: 58, to: 82, title: 'إخوته في مصر' },
    { s: 12, from: 83, to: 101, title: 'لقاء يعقوب وتحقق الرؤيا' },
  ] },
  { id: 'shuayb', name: 'شعيب', keys: ['شعيب'], surahs: [], passages: [
    { s: 11, from: 84, to: 95, title: 'الوفاء بالكيل والميزان' },
    { s: 26, from: 176, to: 191, title: 'أصحاب الأيكة' },
  ] },
  { id: 'ayyub', name: 'أيوب', keys: ['ايوب'], surahs: [], passages: [
    { s: 21, from: 83, to: 84, title: 'دعاؤه وكشف الضر' },
    { s: 38, from: 41, to: 44, title: 'صبره' },
  ] },
  { id: 'musa', name: 'موسى', keys: ['موسى'], surahs: [28], passages: [
    { s: 28, from: 3, to: 13, title: 'المولد والتابوت ورجوعه لأمه' },
    { s: 28, from: 14, to: 28, title: 'الخروج إلى مدين' },
    { s: 20, from: 9, to: 36, title: 'النداء عند الطور والرسالة' },
    { s: 26, from: 10, to: 68, title: 'أمام فرعون والسحرة والبحر' },
    { s: 18, from: 60, to: 82, title: 'موسى والعبد الصالح' },
  ] },
  { id: 'dawud', name: 'داود', keys: ['داود'], surahs: [], passages: [
    { s: 2, from: 249, to: 251, title: 'طالوت وجالوت' },
    { s: 38, from: 17, to: 26, title: 'الأوّاب والخلافة في الأرض' },
    { s: 34, from: 10, to: 11, title: 'الجبال والطير والحديد' },
  ] },
  { id: 'sulayman', name: 'سليمان', keys: ['سليمن', 'سليمان'], surahs: [], passages: [
    { s: 27, from: 15, to: 44, title: 'النمل والهدهد وملكة سبأ' },
    { s: 34, from: 12, to: 14, title: 'الريح والجن ووفاته' },
    { s: 38, from: 30, to: 40, title: 'نعم الأوّاب' },
  ] },
  { id: 'yunus', name: 'يونس', keys: ['يونس', 'النون'], surahs: [10], passages: [
    { s: 37, from: 139, to: 148, title: 'في بطن الحوت' },
    { s: 21, from: 87, to: 88, title: 'دعاء ذي النون' },
    { s: 68, from: 48, to: 50, title: 'الصبر لحكم الله' },
  ] },
  { id: 'zakariya', name: 'زكريا ويحيى', keys: ['زكريا', 'يحيى'], surahs: [], passages: [
    { s: 19, from: 2, to: 15, title: 'دعاء زكريا وبشارة يحيى' },
    { s: 3, from: 37, to: 41, title: 'في المحراب' },
    { s: 21, from: 89, to: 90, title: 'يسارعون في الخيرات' },
  ] },
  { id: 'isa', name: 'مريم وعيسى', keys: ['عيسى', 'مريم'], surahs: [19], passages: [
    { s: 3, from: 42, to: 51, title: 'اصطفاء مريم والبشارة' },
    { s: 19, from: 16, to: 36, title: 'المولد والكلام في المهد' },
    { s: 5, from: 110, to: 118, title: 'نعم الله على عيسى' },
    { s: 61, from: 6, to: 6, title: 'البشارة بأحمد' },
  ] },
];

export const PROPHET_STORIES_NOTE = 'القصص هنا معروضة بآيات القرآن نفسها بالترتيب، ومعاها التفسير الميسر. ما ضفناش أحداث أو حوارات من خارج القرآن، عشان كتير من الروايات التاريخية مختلف فيها.';
