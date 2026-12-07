import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { parsePrivateProfile, type PrivateProfile } from '../utils/privateProfileData';
import { createPrivateProfile, loadPrivateProfile, signInProfile, signOutProfile } from '../utils/privateProfileStore';

type Stage =
  | { kind: 'signin' }
  | { kind: 'unlock' }
  | { kind: 'logout' }
  | { kind: 'import'; preview: PrivateProfile | null }
  | { kind: 'open'; profile: PrivateProfile };
type FieldError = { message: string; field?: string };
type Operation = 'signin' | 'unlock' | 'read' | 'create' | 'logout';

const titles: Record<Stage['kind'], string> = {
  signin: 'Prihlásenie do súkromného profilu',
  unlock: 'Odomknutie súkromných údajov',
  import: 'Prvý import súkromného profilu',
  open: 'Súkromný študijný profil',
  logout: 'Odhlásenie zo súkromného profilu',
};
const minPhraseLength = 16;
const maxFileBytes = 200 * 1024;
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264f12]';
const inputStyle = `block w-full mt-1 border-2 border-[#665D52] bg-white px-3 py-2 ${focus}`;
const primary = `min-h-11 px-4 py-2 bg-[#264f12] hover:bg-[#1e3b16] text-white border-2 border-[#1e3b16] font-bold disabled:opacity-60 ${focus}`;
const secondary = `mc-btn-stone min-h-11 px-4 py-2 font-semibold ${focus}`;
const sectionStyle = 'space-y-4 border-t-2 border-[#D5CEBE] pt-6';
const h2Style = 'text-2xl font-bold';

function input(form: HTMLFormElement, name: string) {
  return form.elements.namedItem(name) as HTMLInputElement;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt className="font-semibold">{label}</dt><dd className="whitespace-pre-line">{value || 'Neuvedené'}</dd></div>;
}

function ProfileRecord({ profile }: { profile: PrivateProfile }) {
  const { student, subjects, periods, timetable, units } = profile;
  const subjectNames = new Map(subjects.map((s) => [s.code, s.name]));
  const times = new Map(periods.map((p) => [p.period, p.time]));
  const sources: Record<string, string> = { edupage: 'EduPage', svp: 'Štátny vzdelávací program', manual: 'Ručný zápis' };
  return (
    <div className="space-y-8 leading-relaxed wrap-anywhere">
      <section className="mc-card p-5 sm:p-6 space-y-4">
        <h2 className={h2Style}>Údaje o študentovi</h2>
        <dl className="grid sm:grid-cols-2 gap-4">
          <Fact label="Celé meno" value={student.fullName} />
          <Fact label="Krstné meno" value={student.firstName} />
          <Fact label="Trieda" value={student.className} />
          <Fact label="Škola" value={student.schoolName} />
          <Fact label="Obdobie" value={student.termLabel} />
        </dl>
        <h3 className="text-lg font-bold">Podpora a preferencie pri učení</h3>
        {student.accommodations.length ? <ul className="list-disc ps-6 space-y-1">
          {student.accommodations.map((item, i) => <li className="whitespace-pre-line" key={i}>{item}</li>)}
        </ul> : <p>Nie sú uvedené.</p>}
      </section>

      <section className={sectionStyle}>
        <h2 className={h2Style}>Predmety a hodnotenie</h2>
        {!subjects.length && <p>V profile nie sú žiadne predmety.</p>}
        {subjects.map((s) => <article key={s.code} className="space-y-3 border-b border-[#D5CEBE] pb-4">
          <h3 className="text-xl font-bold">{s.name} ({s.code})</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Fact label="Vyučuje" value={s.teacher} />
            <Fact label="Hlavný študijný predmet" value={s.isCoreStudy ? 'Áno' : 'Nie'} />
            <Fact label="Známky a hodnotenie" value={s.gradesSummary} />
            <Fact label="Priorita" value={s.priority} />
            <Fact label="Podpora pri dyskalkúlii" value={s.needsDyscalculiaSupport ? 'Áno' : 'Nie'} />
            <Fact label="Poznámka a povzbudenie" value={s.encouragementNote} />
          </dl>
        </article>)}
      </section>

      <section className={sectionStyle}>
        <h2 className={h2Style}>Časy vyučovania</h2>
        {periods.length ? <dl className="grid gap-3 sm:grid-cols-3 tabular-nums">
          {periods.map((p) => <Fact key={p.period} label={`${p.period}. hodina`} value={p.time} />)}
        </dl> : <p>Časy hodín nie sú uvedené.</p>}
      </section>

      <section className={sectionStyle}>
        <h2 className={h2Style}>Týždenný rozvrh</h2>
        {!timetable.length && <p>Rozvrh nie je uvedený.</p>}
        {timetable.map((day) => <div key={day.dayIndex} className="space-y-2">
          <h3 className="text-xl font-bold">{day.fullLabel}{day.shortLabel && ` (${day.shortLabel})`}</h3>
          {day.lessons.length ? <ul className="space-y-2">
            {day.lessons.map((lesson) => <li key={lesson.period}>
              <strong>{lesson.period}. hodina</strong>{times.get(lesson.period) && ` (${times.get(lesson.period)})`}
              {' — '}{subjectNames.get(lesson.subjectCode) || lesson.subjectCode}
              {lesson.teacherShort && ` · Vyučuje: ${lesson.teacherShort}`}
              {lesson.roomOrGroup && ` · Učebňa alebo skupina: ${lesson.roomOrGroup}`}
            </li>)}
          </ul> : <p>Bez vyučovania.</p>}
        </div>)}
      </section>

      <section className={sectionStyle}>
        <h2 className={h2Style}>Tematické celky a učivo</h2>
        {!units.length && <p>V profile nie sú žiadne tematické celky.</p>}
        {units.map((unit) => {
          const created = new Date(unit.createdAtIso);
          return <article key={unit.id} className="space-y-2 border-b border-[#D5CEBE] pb-4">
            <h3 className="text-xl font-bold">{unit.title}</h3>
            <p className="font-semibold">{subjectNames.get(unit.subjectCode) || unit.subjectCode}</p>
            {unit.summary && <p className="whitespace-pre-line">{unit.summary}</p>}
            {unit.lessons.length > 0 && <ul className="list-disc ps-6 space-y-1">
              {unit.lessons.map((lesson, i) => <li className="whitespace-pre-line" key={i}>{lesson}</li>)}
            </ul>}
            <p className="text-sm">Zdroj: {Object.hasOwn(sources, unit.source) ? sources[unit.source] : unit.source || 'Neuvedené'}
              {unit.createdAtIso && <> · Vytvorené: {Number.isNaN(created.getTime()) ? unit.createdAtIso : created.toLocaleDateString('sk-SK')}</>}
            </p>
          </article>;
        })}
      </section>
    </div>
  );
}

export default function PrivateProfileView() {
  const [stage, setStage] = useState<Stage>({ kind: 'signin' });
  const [busy, setBusy] = useState<Operation | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<FieldError | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const revision = useRef(0);
  const ownsAuth = useRef(false);

  useLayoutEffect(() => {
    function release() {
      revision.current++;
      if (ownsAuth.current) {
        ownsAuth.current = false;
        void signOutProfile().catch(() => {});
      }
    }
    function hidePage() {
      release();
      // The browser's back/forward cache can preserve DOM and React state without an unmount.
      flushSync(() => {
        setStage({ kind: 'signin' });
        setResetKey((n) => n + 1);
        setBusy(null);
        setError(null);
        setStatus('');
      });
    }
    window.addEventListener('pagehide', hidePage);
    return () => {
      window.removeEventListener('pagehide', hidePage);
      release();
    };
  }, []);

  useLayoutEffect(() => { heading.current?.focus(); }, [stage.kind, resetKey]);

  function begin(operation: Operation, message: string) {
    setError(null);
    setBusy(operation);
    setStatus(message);
    return ++revision.current;
  }

  function finish(id: number, message = '') {
    if (revision.current !== id) return false;
    setBusy(null);
    setStatus(message);
    return true;
  }

  function invalid(form: HTMLFormElement, field: string, message: string) {
    setStatus('');
    setError({ field, message });
    input(form, field).focus();
  }

  function a11y(name: string, hint?: string) {
    const invalidField = error?.field === name;
    return {
      'aria-invalid': invalidField || undefined,
      'aria-describedby': [hint, invalidField && 'profile-error'].filter(Boolean).join(' ') || undefined,
    };
  }

  async function signin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const email = input(form, 'email');
    const password = input(form, 'account-password');
    if (!email.value.trim() || !email.validity.valid) return invalid(form, 'email', 'Zadaj platnú e-mailovú adresu účtu.');
    if (!password.value) return invalid(form, 'account-password', 'Zadaj heslo k účtu Firebase.');
    const address = email.value.trim();
    const secret = password.value;
    password.value = '';
    ownsAuth.current = true;
    const id = begin('signin', 'Prebieha prihlásenie…');
    try {
      await signInProfile(address, secret);
      if (finish(id, 'Účet je prihlásený. Súkromné údaje sú zatiaľ zamknuté.')) setStage({ kind: 'unlock' });
    } catch {
      if (finish(id)) setError({ message: 'Prihlásenie sa nepodarilo. Skontroluj prihlasovacie údaje a pripojenie.' });
    }
  }

  function lock() {
    revision.current++;
    setStage({ kind: 'unlock' });
    setResetKey((n) => n + 1);
    setBusy(null);
    setError(null);
    setStatus(busy === 'create'
      ? 'Profil je zamknutý. Už potvrdené ukladanie sa tým nezruší.'
      : 'Súkromné údaje sú zamknuté. Účet zostáva prihlásený.');
  }

  async function logout() {
    const id = begin('logout', 'Prebieha odhlásenie…');
    setStage({ kind: 'logout' });
    try {
      await signOutProfile();
      if (!finish(id, 'Odhlásenie bolo úspešné.')) return;
      ownsAuth.current = false;
      setStage({ kind: 'signin' });
    } catch {
      if (finish(id)) setError({ message: 'Údaje sú zamknuté, ale odhlásenie sa nepodarilo potvrdiť. Skús to znova.' });
    }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const control = event.currentTarget;
    const file = control.files?.[0];
    if (stage.kind !== 'import' || !control.form) return;
    setStage({ kind: 'import', preview: null });
    input(control.form, 'consent').checked = false;
    const id = begin('read', 'Kontroluje sa súbor v tomto zariadení…');
    if (!file || file.size > maxFileBytes) {
      control.value = '';
      finish(id);
      if (file) setError({ field: 'file', message: 'Súbor je príliš veľký. Vyber JSON súbor s veľkosťou najviac 200 KiB.' });
      return;
    }
    try {
      const text = await file.text();
      if (revision.current !== id) return;
      const preview = parsePrivateProfile(JSON.parse(text));
      if (finish(id, 'Súbor je platný. Skontroluj náhľad; zatiaľ sa nič neodoslalo.')) {
        setStage({ kind: 'import', preview });
      }
    } catch {
      if (!finish(id)) return;
      control.value = '';
      setError({ field: 'file', message: 'Súbor sa nepodarilo prečítať ako profil Študovne. Vyber platný JSON profil verzie 1.' });
    }
  }

  async function submitVault(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (stage.kind !== 'unlock' && stage.kind !== 'import')) return;
    const form = event.currentTarget;
    const phrase = input(form, 'phrase').value;
    if (!phrase.trim()) return invalid(form, 'phrase', 'Zadaj samostatnú frázu k súkromným údajom.');
    if (stage.kind === 'unlock') {
      const id = begin('unlock', 'Kontroluje sa súkromný profil…');
      try {
        const profile = await loadPrivateProfile(phrase);
        if (finish(id, profile ? 'Profil je odomknutý.' : 'Pre tento účet ešte nie je uložený profil.')) {
          setStage(profile ? { kind: 'open', profile } : { kind: 'import', preview: null });
        }
      } catch {
        if (finish(id)) setError({ message: 'Profil sa nepodarilo otvoriť. Skontroluj frázu, pripojenie a prístup k profilu.' });
      }
      return;
    }
    if (Array.from(phrase.trim()).length < minPhraseLength || new Set(phrase.replace(/\s/g, '')).size < 4) {
      return invalid(form, 'phrase', `Použi aspoň ${minPhraseLength} znakov, z toho aspoň štyri rôzne znaky okrem medzier.`);
    }
    if (input(form, 'confirmation').value !== phrase) return invalid(form, 'confirmation', 'Frázy sa nezhodujú. Zadaj rovnakú frázu do oboch polí.');
    if (!stage.preview) return invalid(form, 'file', 'Vyber platný súbor a počkaj na zobrazenie náhľadu.');
    if (!input(form, 'consent').checked) return invalid(form, 'consent', 'Pred uložením potvrď import vybraného profilu.');
    const profile = stage.preview;
    const id = begin('create', 'Profil sa šifruje a ukladá. Čaká sa na potvrdenie zo servera…');
    try {
      await createPrivateProfile(profile, phrase);
      if (finish(id, 'Zašifrovaný profil bol uložený.')) setStage({ kind: 'open', profile });
    } catch {
      if (finish(id)) setError({ message: 'Uloženie sa nepodarilo potvrdiť. Skontroluj pripojenie. Ak už profil existuje, zamkni ho a znova odomkni. Existujúci profil sa neprepisuje.' });
    }
  }

  const importing = stage.kind === 'import';
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <h1 ref={heading} tabIndex={-1} className={`font-display text-3xl font-bold ${focus}`}>{titles[stage.kind]}</h1>
      <div>
        <div role="status" className="font-semibold text-[#264f12]">{status}</div>
        <div role="alert" id="profile-error">{error && <p className="border-2 border-red-800 bg-red-50 px-4 py-3 text-red-900">{error.message}</p>}</div>
      </div>

      {stage.kind === 'signin' && <form key={`account-${resetKey}`} onSubmit={signin} noValidate className="mc-card p-5 sm:p-6 space-y-5">
        <p>Použi svoj existujúci účet Firebase. Jeho heslo slúži len na prihlásenie. Súkromné údaje odomkneš v ďalšom kroku inou frázou.</p>
        <div>
          <label htmlFor="profile-email" className="font-semibold">E-mail účtu Firebase</label>
          <input id="profile-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required {...a11y('email')} className={inputStyle} />
        </div>
        <div>
          <label htmlFor="profile-password" className="font-semibold">Heslo k účtu Firebase</label>
          <input id="profile-password" name="account-password" type="password" autoComplete="current-password" required {...a11y('account-password')} className={inputStyle} />
        </div>
        <button type="submit" disabled={Boolean(busy)} className={primary}>Prihlásiť sa</button>
      </form>}

      {(stage.kind === 'unlock' || stage.kind === 'import') && <form key={`vault-${resetKey}`} onSubmit={submitVault} noValidate className="mc-card p-5 sm:p-6 space-y-5">
        <div>
          <label htmlFor="profile-phrase" className="font-semibold">{importing ? 'Nová fráza k súkromným údajom' : 'Fráza k súkromným údajom'}</label>
          <p id="profile-phrase-hint" className="mt-1 text-sm leading-relaxed">{importing
            ? `Túto frázu môžeš ešte zmeniť. Zvoľ si viacero nesúvisiacich slov (spolu aspoň ${minPhraseLength} znakov, z toho aspoň štyri rôzne znaky okrem medzier). Nepouži heslo k účtu. Bez frázy sa údaje nedajú obnoviť, ani po zmene hesla k účtu.`
            : `Nie je to heslo k účtu Firebase. Ak profil ešte nemáš, zvoľ si novú frázu z viacerých slov (aspoň ${minPhraseLength} znakov). Po kontrole účtu môžeš importovať súbor.`}</p>
          <input id="profile-phrase" name="phrase" type="password" autoComplete={importing ? 'section-vault new-password' : 'section-vault current-password'} autoCapitalize="none" spellCheck={false} required {...a11y('phrase', 'profile-phrase-hint')} className={inputStyle} />
        </div>
        {stage.kind === 'import' && <>
          <div>
            <label htmlFor="profile-confirmation" className="font-semibold">Zopakuj novú frázu</label>
            <input id="profile-confirmation" name="confirmation" type="password" autoComplete="section-vault new-password" required {...a11y('confirmation')} className={inputStyle} />
          </div>
          <div>
            <label htmlFor="profile-file" className="font-semibold">Súbor súkromného profilu</label>
            <p id="profile-file-hint" className="mt-1 text-sm">Vyber lokálny JSON súbor Študovne (verzia 1, najviac 200 KiB). Výber súbor neodošle.</p>
            <input id="profile-file" name="file" type="file" accept=".json,application/json" required onChange={selectFile} disabled={busy === 'create'} {...a11y('file', 'profile-file-hint')} className={`${inputStyle} text-sm file:font-semibold file:mr-2`} />
          </div>
          {stage.preview && <div className="space-y-1 border-y border-[#D5CEBE] py-3 wrap-anywhere">
            <h2 className="text-lg font-bold">Náhľad vybraného profilu</h2>
            <p>{stage.preview.student.fullName} · {stage.preview.student.className} · {stage.preview.student.termLabel}</p>
            <p>Počet predmetov: {stage.preview.subjects.length}. Počet tematických celkov: {stage.preview.units.length}.</p>
          </div>}
          <label htmlFor="profile-consent" className="flex items-start gap-3">
            <input id="profile-consent" name="consent" type="checkbox" required disabled={!stage.preview || busy === 'create'} {...a11y('consent')} className={`mt-1 size-5 shrink-0 ${focus}`} />
            Potvrdzujem, že chcem tento profil zašifrovať na zariadení a uložiť ho do svojho účtu.
          </label>
        </>}
        <button type="submit" disabled={Boolean(busy)} className={primary}>{importing ? 'Zašifrovať a uložiť profil' : 'Odomknúť alebo začať prvý import'}</button>
      </form>}

      {stage.kind !== 'signin' && <div className="flex flex-wrap gap-3">
        {(stage.kind === 'open' || importing || busy === 'unlock') && <button type="button" onClick={lock} className={secondary}>Zamknúť profil</button>}
        <button type="button" onClick={logout} disabled={busy === 'logout'} className={secondary}>Odhlásiť sa z účtu</button>
      </div>}
      {stage.kind === 'open' && <ProfileRecord profile={stage.profile} />}
    </main>
  );
}
