import { useState } from 'react';

interface Props {
  form: { title_fa: string; description_fa?: string; fields: any[] };
  onSubmit: (answers: Record<string, unknown>) => void;
}

export default function DynamicFormRenderer({ form, onSubmit }: Props) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  return (
    <div className="bg-[#17171f] p-4 rounded-xl border border-white/10 space-y-4">
      <h3 className="text-lg font-bold">{form.title_fa}</h3>
      {form.description_fa && <p className="text-sm text-hint">{form.description_fa}</p>}
      <form
        onSubmit={(e) => { e.preventDefault(); onSubmit(answers); }}
        className="space-y-3"
      >
        {form.fields.map((f: any) => (
          <div key={f.id} className="space-y-1">
            <label className="text-sm font-medium block">{f.label}{f.required ? ' *' : ''}</label>
            {f.type === 'select' ? (
              <select className="mn-input" value={String(answers[f.id] || '')} onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}>
                <option value="">{f.placeholder || 'انتخاب کنید'}</option>
                {(f.options || []).map((o: string) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea className="mn-input" rows={3} value={String(answers[f.id] || '')} onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })} placeholder={f.placeholder} />
            ) : (
              <input className="mn-input" type={f.type === 'url' ? 'url' : 'text'} value={String(answers[f.id] || '')} onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })} placeholder={f.placeholder} />
            )}
          </div>
        ))}
        <button className="mn-btn w-full" type="submit">ثبت</button>
      </form>
    </div>
  );
}
