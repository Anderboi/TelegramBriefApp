import { Document, Page, Text, View, StyleSheet, Font, Link } from '@react-pdf/renderer';
import type { ConfirmedBriefState } from '@/lib/brief-review-data';
import { confirmedBriefReview } from '@/lib/brief-review-data';
import { buildPdfContent, PDF_CONTENT_REVISION, withExportPrivacy, type PdfMode } from '@/lib/brief-pdf-content';
import { confirmedPdfAdvice } from '@/lib/brief-pdf-advice';
import { REVIEW_SECTIONS, type ReviewRow, type ReviewDetail, type ReviewSection } from '@/lib/brief-review';
import { compactPdfField, printableText, unansweredPdfRows, webLink } from '@/lib/brief-pdf-layout';
import { objectSummary } from '@/lib/brief-object';

// The existing bundled static fonts are retained for offline rendering.
// Onest requires licensed local static files and a separate font/precache verification.
Font.register({ family: 'Roboto', fonts: [
  { src: '/fonts/roboto-regular.ttf' },
  { src: '/fonts/roboto-bold.ttf', fontWeight: 'bold' },
] });
const T = { black: '#22261F', muted: '#646B5F', border: '#C5CABE', surface: '#F7F8F3', page: 16 * 72 / 25.4 } as const;
const S = StyleSheet.create({
  page: { paddingTop: 62, paddingBottom: 60, paddingLeft: T.page, paddingRight: T.page, fontFamily: 'Roboto', fontSize: 10.5, lineHeight: 1.4, color: T.black, backgroundColor: '#FFFFFF' },
  runningHeader: { position: 'absolute', top: 25, left: T.page, right: T.page, flexDirection: 'row', justifyContent: 'space-between', borderBottom: `0.5 solid ${T.border}`, paddingBottom: 7, fontSize: 8, color: T.muted },
  title: { fontSize: 18, fontWeight: 'bold', lineHeight: 1.3, marginBottom: 7 },
  meta: { fontSize: 9, color: T.muted, marginBottom: 10 },
  intro: { fontSize: 9, color: T.muted, lineHeight: 1.4, marginBottom: 15 },
  section: { marginBottom: 17 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 9, borderTop: `0.75 solid ${T.black}`, paddingTop: 8, marginBottom: 9 },
  sectionNumber: { fontSize: 10, fontWeight: 'bold', color: T.muted, width: 21, flexShrink: 0 },
  sectionTitle: { flex: 1, fontSize: 12, fontWeight: 'bold', lineHeight: 1.35 },
  group: { marginBottom: 9 },
  groupTitle: { fontSize: 11, fontWeight: 'bold', lineHeight: 1.35, backgroundColor: T.surface, paddingHorizontal: 7, paddingVertical: 5, marginBottom: 4 },
  compactField: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 4, borderBottom: `0.5 solid ${T.border}` },
  compactLabel: { width: '34%', flexShrink: 0, fontSize: 9.5, color: T.muted, lineHeight: 1.4 },
  compactValue: { flex: 1, minWidth: 0, fontSize: 10.5, lineHeight: 1.4 },
  field: { paddingTop: 6, paddingBottom: 6, borderBottom: `0.5 solid ${T.border}` },
  label: { fontSize: 9.5, color: T.muted, marginBottom: 3, lineHeight: 1.4 },
  value: { fontSize: 10.5, lineHeight: 1.4 },
  equipment: { marginTop: 7, marginBottom: 6, paddingLeft: 9, borderLeft: `0.75 solid ${T.border}` },
  itemTitle: { fontSize: 11, fontWeight: 'bold', lineHeight: 1.35, marginBottom: 3 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 2 },
  detailField: { paddingVertical: 4 },
  link: { color: T.black, textDecoration: 'underline' },
  empty: { fontSize: 10, color: T.muted, lineHeight: 1.4, paddingVertical: 5 },
  appendixHeading: { fontSize: 12, fontWeight: 'bold', borderTop: `0.75 solid ${T.black}`, paddingTop: 8, marginTop: 13, marginBottom: 6 },
  appendixGroup: { marginBottom: 8 },
  adviceTitle: { fontSize: 11, fontWeight: 'bold', lineHeight: 1.35, marginBottom: 3 },
  scope: { fontSize: 9, color: T.muted, marginBottom: 4, lineHeight: 1.4 },
  advice: { marginBottom: 9, paddingBottom: 7, borderBottom: `0.5 solid ${T.border}` },
  footer: { position: 'absolute', bottom: 27, left: T.page, right: T.page, color: T.muted, borderTop: `0.5 solid ${T.border}`, paddingTop: 7, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8 },
  signatures: { marginTop: 18, paddingTop: 10, borderTop: `0.75 solid ${T.black}` },
  signatureTitle: { fontSize: 11, fontWeight: 'bold', marginBottom: 12 },
  signatureRow: { flexDirection: 'row', gap: 28 },
  signature: { flex: 1 },
  signatureLine: { height: 26, borderBottom: `0.5 solid ${T.black}`, marginBottom: 5 },
});

type OptionalAnswers = { [K in Exclude<keyof ConfirmedBriefState, 'commonData'>]?: NonNullable<ConfirmedBriefState[K]> };
export type BriefPDFDocumentProps = OptionalAnswers & { commonData: NonNullable<ConfirmedBriefState['commonData']>; generatedAt?: Date; mode?: PdfMode; hidePersonal?: boolean };

function BodyValue({ value, url = false, compact = false }: { value: string; url?: boolean; compact?: boolean }) {
  const href = url ? webLink(value) : undefined;
  const display = printableText(value);
  return <Text style={compact ? S.compactValue : S.value} orphans={2} widows={2}>{href ? <Link src={href} style={S.link}>{display}</Link> : display}</Text>;
}

function Detail({ detail }: { detail: ReviewDetail }) {
  const compact = detail.kind !== 'url' && detail.label !== 'Описание' && compactPdfField(detail);
  return compact ? <View style={S.detailRow} wrap={false}>
    <Text style={S.compactLabel}>{printableText(detail.label)}</Text><BodyValue value={detail.value} compact/>
  </View> : <View style={S.detailField}>
    <Text style={S.label} minPresenceAhead={30}>{printableText(detail.label)}</Text>
    <BodyValue value={detail.value} url={detail.kind === 'url'}/>
  </View>;
}

function Field({ row }: { row: ReviewRow }) {
  if (row.equipmentDetails) return <View style={S.equipment}>
    <Text style={S.itemTitle} minPresenceAhead={30} orphans={2} widows={2}>{printableText(row.label)}</Text>
    {row.equipmentDetails.length ? row.equipmentDetails.map((detail, i) => <Detail key={i} detail={detail}/>) : <Text style={S.empty}>{printableText(row.value)}</Text>}
  </View>;
  if (compactPdfField(row)) return <View style={S.compactField} wrap={false}>
    <Text style={S.compactLabel}>{printableText(row.label)}</Text><BodyValue value={row.value} compact/>
  </View>;
  // Long answers can flow over pages. Only the label is kept with the beginning.
  return <View style={S.field}>
    <Text style={S.label} minPresenceAhead={30} orphans={2} widows={2}>{printableText(row.label)}</Text>
    <BodyValue value={row.value}/>
  </View>;
}
function Fields({ rows, empty }: { rows: readonly ReviewRow[]; empty: string }) {
  return rows.length ? <>{rows.map((row, i) => <Field key={i} row={row}/>)}</> : <Text style={S.empty}>{empty}</Text>;
}
function Section({ section }: { section: ReviewSection }) {
  return <View style={S.section}>
    <View style={S.sectionHeader} wrap={false} minPresenceAhead={48}>
      <Text style={S.sectionNumber}>{String(section.step).padStart(2, '0')}</Text>
      <Text style={S.sectionTitle}>{section.title}</Text>
    </View>
    {section.groups.length ? section.groups.map(group => <View key={group.id} style={S.group}>
      {group.title && <Text style={S.groupTitle} minPresenceAhead={40} orphans={2} widows={2}>{printableText(group.title)}</Text>}
      <Fields rows={group.rows} empty="Пожелания пока не указаны"/>
    </View>) : <Text style={S.empty}>Ответы пока не указаны</Text>}
  </View>;
}
function RunningHeader({ label }: { label: string }) {
  return <View fixed style={S.runningHeader}><Text>21·11 / Brief</Text><Text>{label}</Text></View>;
}
function Footer() {
  return <View fixed style={S.footer}>
    <Text>Техническое задание · ред. {PDF_CONTENT_REVISION}</Text>
    <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}/>
  </View>;
}

export default function BriefPDFDocument({ commonData, residentsData, premisesData, interiorData, demolitionData, constructionData, equipmentData, engineeringData, generatedAt, mode = 'brief', hidePersonal = false }: BriefPDFDocumentProps) {
  const state: ConfirmedBriefState = {
    commonData: withExportPrivacy(commonData, hidePersonal),
    residentsData: residentsData ?? null, premisesData: premisesData ?? null, interiorData: interiorData ?? null,
    demolitionData: demolitionData ?? null, constructionData: constructionData ?? null, equipmentData: equipmentData ?? null, engineeringData: engineeringData ?? null,
  };
  const content = buildPdfContent(confirmedBriefReview(state), mode, mode === 'extended' ? confirmedPdfAdvice(state) : []);
  const { name, contract } = objectSummary(withExportPrivacy(commonData, hidePersonal));
  const date = (generatedAt ?? new Date()).toLocaleDateString('ru-RU');
  const title = 'Техническое задание';
  const subtitle = mode === 'extended' ? 'С рекомендациями' : 'Основной документ';
  const missing = content.sections.filter(section => section.emptyTopics.length > 0);
  return <Document title={title} author="21·11" subject="Техническое задание на дизайн-проект">
    {/* One continuous flow for confirmed answers; no artificial page groups. */}
    <Page size="A4" style={S.page} wrap>
      <RunningHeader label="Техническое задание"/>
      <Text style={S.title} minPresenceAhead={50}>{title}</Text>
      <Text style={S.meta}>{date} · Редакция {PDF_CONTENT_REVISION} · {subtitle}</Text>
      {contract && <Text style={S.meta}>{printableText(`Договор № ${contract}`)}</Text>}
      <Text style={S.intro}>Документ для обсуждения и согласования. Пожелания заказчика не являются проверенными проектными решениями.</Text>
      {content.sections.map(section => <Section key={section.step} section={section}/>)}
      <Footer/>
    </Page>
    <Page size="A4" style={S.page} wrap>
      <RunningHeader label="Открытые вопросы"/>
      <Text style={S.title} minPresenceAhead={50}>Открытые вопросы</Text>
      <Text style={S.intro}>Отдельно от сформулированных пожеланий. Неуказанный ответ не означает, что потребность отсутствует.</Text>
      <Text style={S.appendixHeading} minPresenceAhead={40}>Решения к обсуждению</Text>
      <Fields rows={content.questions} empty="Явных открытых решений не отмечено."/>
      <Text style={S.appendixHeading} minPresenceAhead={40}>Привязки к помещениям</Text>
      <Fields rows={content.links} empty="Не обнаружено незаданных или неразрешённых привязок."/>
      <Text style={S.appendixHeading} minPresenceAhead={40}>Темы без ответа</Text>
      <Text style={S.intro}>Необязательные темы; их можно уточнить при необходимости.</Text>
      {missing.length ? missing.map(section => <View key={section.step} style={S.appendixGroup}>
        <Text style={S.groupTitle} minPresenceAhead={36}>{String(section.step).padStart(2, '0')} · {section.title}</Text>
        {unansweredPdfRows(section).map((row,i) => <Field key={i} row={row}/>)}
      </View>) : <Text style={S.empty}>Во всех учитываемых темах есть ответ или отмечено уточнение.</Text>}
      {name && <Text style={S.meta}>{printableText(`Заказчик: ${name}`)}</Text>}
      <View style={S.signatures} wrap={false}>
        <Text style={S.signatureTitle}>Для согласования технического задания</Text>
        <View style={S.signatureRow}>
          <View style={S.signature}><Text style={S.label}>Заказчик</Text><View style={S.signatureLine}/></View>
          <View style={S.signature}><Text style={S.label}>Исполнитель (дизайнер)</Text><View style={S.signatureLine}/></View>
        </View>
      </View>
      <Footer/>
    </Page>
    {mode === 'extended' && <Page size="A4" style={S.page} wrap>
      <RunningHeader label="Рекомендации"/>
      <Text style={S.title} minPresenceAhead={50}>Приложение · рекомендации</Text>
      <Text style={S.intro}>Подсказки на основе подтверждённых ответов. Это вопросы и ориентиры для обсуждения, а не требования заказчика, назначенные системы или техническое заключение.</Text>
      {REVIEW_SECTIONS.map((section, index) => {
        const tips = content.advice.filter(tip => tip.step === index + 1);
        return tips.length ? <View key={section} style={S.appendixGroup}>
          <Text style={S.appendixHeading} minPresenceAhead={50}>{String(index + 1).padStart(2, '0')} · {section}</Text>
          {tips.map((tip, i) => <View key={i} style={S.advice}>
            <Text style={S.adviceTitle} minPresenceAhead={38} orphans={2} widows={2}>{printableText(tip.title)}</Text>
            {tip.scopes?.length ? <Text style={S.scope} minPresenceAhead={30} orphans={2} widows={2}>{printableText(`Помещения: ${tip.scopes.join('; ')}`)}</Text> : null}
            <BodyValue value={tip.explanation}/>
          </View>)}
        </View> : null;
      })}
      {!content.advice.length && <Text style={S.empty}>Дополнительные рекомендации не сформированы.</Text>}
      <Footer/>
    </Page>}
  </Document>;
}
