"use client";

import { useMemo, useState } from 'react';
import { BlobProvider } from '@react-pdf/renderer';
import PDFDocument, { type BriefPDFDocumentProps } from '@/app/components/PDFDocument';
import type { PdfMode } from '@/lib/brief-pdf-content';
import { Button } from '@/components/ui/button';

type Props = Omit<BriefPDFDocumentProps, 'mode' | 'hidePersonal' | 'generatedAt'>;
export function BriefPDFExport({ commonData, residentsData, premisesData, interiorData, demolitionData, constructionData, equipmentData, engineeringData }: Props) {
  const [mode, setMode] = useState<PdfMode>('brief');
  const [exclude, setExclude] = useState(false);
  const [preview, setPreview] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [generatedAt, setGeneratedAt] = useState<Date | null>(null);
  const hidePersonal = commonData.hideDetails === true || exclude;
  const document = useMemo(() => generatedAt ? <PDFDocument {...{ commonData, residentsData, premisesData, interiorData, demolitionData, constructionData, equipmentData, engineeringData, mode, hidePersonal, generatedAt }}/> : null, [commonData, residentsData, premisesData, interiorData, demolitionData, constructionData, equipmentData, engineeringData, mode, hidePersonal, generatedAt]);
  const date = generatedAt ? `${generatedAt.getFullYear()}-${String(generatedAt.getMonth() + 1).padStart(2, '0')}-${String(generatedAt.getDate()).padStart(2, '0')}` : '';
  const fileName = `brief_${date}${mode === 'extended' ? '_extended' : ''}.pdf`;
  return <section aria-labelledby="brief-pdf-export-title" className="space-y-3 rounded-lg border border-border bg-card p-4">
    <h3 id="brief-pdf-export-title" tabIndex={-1} className="scroll-mt-4 text-base font-medium">Скачать техническое задание</h3>
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Вариант документа</legend>
      {([
        ['brief', 'Техническое задание', 'Ответы и открытые вопросы'],
        ['extended', 'ТЗ с рекомендациями', 'Ответы, открытые вопросы и дополнительные ориентиры'],
      ] as const).map(([value, label, description]) => <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input px-3 py-2 text-sm">
        <input type="radio" name="pdf-variant" value={value} checked={mode === value} onChange={() => {setMode(value); setGeneratedAt(null); setPreview(false);}} className="size-5 shrink-0 accent-primary"/>
        <span><span className="block font-medium">{label}</span><span className="block text-xs text-muted-foreground">{description}</span></span>
      </label>)}
    </fieldset>
    <label className="flex min-h-11 items-start gap-3 text-sm">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={hidePersonal} disabled={commonData.hideDetails === true} onChange={event => {setExclude(event.target.checked); setGeneratedAt(null); setPreview(false);}}/>
      <span>Исключить имя, адрес, телефон, email и номер договора{commonData.hideDetails && <span className="block text-xs text-muted-foreground">Уже скрыто в разделе «Объект».</span>}</span>
    </label>
    <p className="text-xs text-muted-foreground">Настройка не меняет сохранённые ответы. Проверьте свободные комментарии и ссылки: личные сведения в них не удаляются автоматически.</p>
    {/* No PDF layout/render work before an explicit request. A changed option
        unmounts the old provider and requires a new document. */}
    {!document && <Button type="button" className="min-h-11 w-full" onClick={() => setGeneratedAt(new Date())}>Подготовить PDF</Button>}
    {document && <BlobProvider key={`${mode}:${hidePersonal}:${attempt}`} document={document}>
      {({ url, loading, error }) => error ? <div role="alert" className="space-y-2 text-sm"><p>Не удалось подготовить PDF.</p><Button type="button" variant="outline" onClick={() => setAttempt(n => n + 1)}>Повторить</Button></div> : loading || !url ? <p role="status" className="text-sm text-muted-foreground">Подготовка документа…</p> : <div className="space-y-3">
        <a href={url} download={fileName} className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Скачать PDF</a>
        <Button type="button" variant="outline" className="hidden w-full md:inline-flex" aria-expanded={preview} aria-controls={preview ? "brief-pdf-preview" : undefined} onClick={() => setPreview(v => !v)}>{preview ? 'Скрыть предпросмотр' : 'Показать PDF'}</Button>
        {preview && <iframe id="brief-pdf-preview" title="Предпросмотр технического задания" src={url} className="hidden h-[500px] w-full border border-border md:block"/>}
      </div>}
    </BlobProvider>}
    <p className="text-xs text-muted-foreground">Документ формируется на вашем устройстве.</p>
  </section>;
}
