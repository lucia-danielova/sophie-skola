import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'Služba na automatické spracovanie učiva nie je momentálne nakonfigurovaná. Skontroluj API kľúč v Settings > Secrets.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Nepodarilo sa overiť prístup k AI službe. Skontroluj prosím svoj API kľúč v Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Limit požiadaviek bol dočasne vyčerpaný. Skús to prosím o chvíľu znova.',
    };
  }
  return {
    status: 500,
    message: 'Pri spracovaní materiálov nastala neočakávaná chyba. Skús to prosím znova.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const isTransient =
      raw.includes('500') ||
      raw.includes('503') ||
      raw.includes('UNAVAILABLE') ||
      raw.includes('fetch');
    if (retries > 0 && isTransient) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

interface IncomingAttachment {
  name: string;
  mimeType: string;
  dataBase64?: string;
  textContent?: string;
}

const ALLOWED_INLINE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const edupageUnitsSchema = {
  type: Type.OBJECT,
  properties: {
    units: {
      type: Type.ARRAY,
      description: 'Zoznam prehľadných tematických celkov vytvorených presne zo skopírovaného EduPage učiva.',
      items: {
        type: Type.OBJECT,
        properties: {
          subjectCode: {
            type: Type.STRING,
            description:
              'Kód predmetu zo Sophiinho rozvrhu 8.C: MAT, SJL, ANJ, FYZ, CHE, BIO, DEJ, GEG, OBN, INF, ETV, VUM, VYV, HUV, THD, TSV.',
          },
          title: {
            type: Type.STRING,
            description: 'Názov tematického celku v slovenčine, napr. „Lineárne rovnice“ alebo „Bunka a organizmy“.',
          },
          summary: {
            type: Type.STRING,
            description: 'Krátke, zrozumiteľné 1–2 vetové zhrnutie celku pre Sophiu.',
          },
          lessons: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Konkrétne témy/hodiny presne z EduPage textu patriace do tohto celku.',
          },
        },
        required: ['subjectCode', 'title', 'summary', 'lessons'],
      },
    },
  },
  required: ['units'],
};

const studyPackSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Výstižný slovenský názov dnešného učiva presne podľa fotiek zo zošita.',
    },
    subjectCode: {
      type: Type.STRING,
      description:
        'Kód predmetu zo Sophiinho rozvrhu 8.C: MAT, SJL, ANJ, FYZ, CHE, BIO, DEJ, GEG, OBN, INF, ETV, VUM, VYV, HUV, THD, TSV.',
    },
    summary: {
      type: Type.STRING,
      description: 'Krátke, pokojné zhrnutie v 2 vetách presne podľa toho, čo je v zošite.',
    },
    homePlan: {
      type: Type.ARRAY,
      description:
        '4 krátke, zvládnuteľné kroky učebného plánu na doma (každý 4–8 minút), navrhnuté pre žiačku s dyskalkúliou bez časového stresu.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          durationMinutes: { type: Type.INTEGER },
          targetMode: {
            type: Type.STRING,
            description: 'Jedna z hodnôt: notes, flashcards, quiz, tutor',
          },
        },
        required: ['id', 'title', 'description', 'durationMinutes', 'targetMode'],
      },
    },
    sourceSections: {
      type: Type.ARRAY,
      description: 'Číslovaný verný prepis alebo výťah všetkých hlavných častí z fotiek zo zošita.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          excerpt: { type: Type.STRING },
        },
        required: ['id', 'label', 'excerpt'],
      },
    },
    keyPoints: {
      type: Type.ARRAY,
      description:
        '4 až 7 prehľadných bodov učiva priamo zo zošita, rozdelených na malé kroky vhodné aj pri dyskalkúlii.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          heading: { type: Type.STRING },
          explanation: { type: Type.STRING },
          stepByStep: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Krátke očíslované mikrokroky (1 krok = 1 operácia alebo 1 myšlienka), povinné pri číslach, vzorcoch, výpočtoch, jednotkách alebo letopočtoch.',
          },
          realLifeAnalogy: {
            type: Type.STRING,
            description:
              'Konkrétna vizuálna predstava z bežného života (napr. peniaze, schody, dieliky pizze, fľaša vody), aby si to Sophia ľahko predstavila.',
          },
          memoryTip: {
            type: Type.STRING,
            description: 'Jednoduchá pomôcka na zapamätanie bez zahltenia.',
          },
          watchOut: {
            type: Type.STRING,
            description:
              'Jemné upozornenie na častý chyták (napr. zámena znamienka, jednotky, poradie číslic), ak je relevantný.',
          },
          sourceRef: { type: Type.STRING },
        },
        required: ['id', 'heading', 'explanation', 'sourceRef'],
      },
    },
    flashcards: {
      type: Type.ARRAY,
      description: '6 až 10 jasných kartičiek na aktívne opakovanie výhradne z faktov v zošite.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          front: { type: Type.STRING },
          back: { type: Type.STRING },
          hint: { type: Type.STRING },
          sourceRef: { type: Type.STRING },
        },
        required: ['id', 'front', 'back', 'hint', 'sourceRef'],
      },
    },
    quizQuestions: {
      type: Type.ARRAY,
      description:
        '5 až 8 testových otázok so 4 možnosťami priamo zo zošita. Pri výpočtoch používaj malé prehľadné čísla a vo vysvetlení ukáž postup krok po kroku.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
          sourceRef: { type: Type.STRING },
        },
        required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'sourceRef'],
      },
    },
    fillBlanks: {
      type: Type.ARRAY,
      description: '4 až 6 krátkych doplňovacích viet na kľúčové pojmy, vzorce alebo vzťahy zo zošita.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          sentenceBefore: { type: Type.STRING },
          answer: { type: Type.STRING },
          sentenceAfter: { type: Type.STRING },
          hint: { type: Type.STRING },
          sourceRef: { type: Type.STRING },
        },
        required: ['id', 'sentenceBefore', 'answer', 'sentenceAfter', 'hint', 'sourceRef'],
      },
    },
  },
  required: [
    'title',
    'subjectCode',
    'summary',
    'homePlan',
    'sourceSections',
    'keyPoints',
    'flashcards',
    'quizQuestions',
    'fillBlanks',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '35mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Parse pasted EduPage curriculum into structured thematic units for Sophia (8.C)
  app.post('/api/edupage/parse-units', async (req, res) => {
    try {
      const body = req.body as {
        subjectCode?: string;
        edupageText?: string;
      };
      const edupageText = typeof body.edupageText === 'string' ? body.edupageText.trim() : '';
      if (edupageText.length < 15) {
        return res.status(400).json({
          error: 'Vlož prosím skopírované učivo z EduPage (aspoň 15 znakov).',
        });
      }

      const subjectHint = body.subjectCode?.trim()
        ? `Predvolený predmet zadaný rodičom: ${body.subjectCode.trim()}. Ak text obsahuje hodiny z viacerých predmetov, priraď každému celku správny kód predmetu.`
        : 'Rozpoznaj správny kód predmetu pre každý celok zo Sophiinho rozvrhu 8.C (MAT, SJL, ANJ, FYZ, CHE, BIO, DEJ, GEG, OBN, INF...).';

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `${subjectHint}\n\n=== SKOPÍROVANÉ UČIVO Z EDUPAGE ===\n${edupageText.slice(0, 45000)}`,
          config: {
            systemInstruction:
              'Si slovenská pedagogická asistentka pre 14-ročnú Sophiu (8.C), ktorá má dyskalkúliu. ' +
              'Zoskup skopírované hodiny a témy z EduPage do logických, prehľadných tematických celkov. ' +
              'PRÍSNE PRAVIDLO: Použi iba témy, ktoré sú reálne v skopírovanom texte z EduPage — nič si nevymýšľaj ani nepridávaj cudzie kapitoly. ' +
              'Píš jasnou, povzbudivou slovenčinou s bezchybnou diakritikou.',
            responseMimeType: 'application/json',
            responseSchema: edupageUnitsSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Nepodarilo sa rozdeliť text z EduPage. Skús to prosím znova.',
        });
      }

      const parsed = JSON.parse(rawText) as { units?: unknown[] };
      return res.json({ units: parsed.units ?? [] });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 2. Generate daily dyscalculia-friendly home study plan + tests from notebook photos / notes
  app.post('/api/study-packs/generate', async (req, res) => {
    try {
      const body = req.body as {
        title?: string;
        subjectCode?: string;
        unitTitle?: string;
        focusNote?: string;
        pastedText?: string;
        attachments?: IncomingAttachment[];
      };

      const attachments = Array.isArray(body.attachments) ? body.attachments : [];
      const pastedText = typeof body.pastedText === 'string' ? body.pastedText.trim() : '';

      if (attachments.length === 0 && pastedText.length < 15) {
        return res.status(400).json({
          error:
            'Prilož prosím aspoň jednu fotku zo zošita, PDF alebo textový súbor, alebo vlož poznámky (min. 15 znakov).',
        });
      }

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      const instructionLines = [
        'Analyzuj priložené fotky zo zošita alebo poznámky pre Sophiu (14 rokov, 8.C), ktorá má dyskalkúliu.',
        'PRÍSNE PRAVIDLO 1 (Vernost prílohám): Použi VÝHRADNE fakty, definície, príklady, vzorce, letopočty a pojmy, ktoré sú na fotkách/v texte. Nič si nedomýšľaj navyše.',
        'PRÍSNE PRAVIDLO 2 (Podpora pre dyskalkúliu):',
        '- Pri všetkých číslach, vzorcoch, príkladoch, prevodoch jednotiek a letopočtoch rozdeľ vysvetlenie do krátkych mikrokrokov (stepByStep: 1 krok = 1 jednoduchá operácia).',
        '- Každý abstraktný pojem alebo vzorec prelož do bežnej slovenčiny a pridaj konkrétnu predstavu z reálneho života (realLifeAnalogy).',
        '- Upozorni na bežné chytáky (watchOut: napr. zámena znamienka +/-, jednotky, poradie operácií).',
        '- Priprav realistický 4-krokový plán učenia na doma (homePlan), kde každý krok trvá len 4–8 minút, aby sa to Sophia naozaj naučila bez zahltenia a stresu.',
      ];
      if (body.title?.trim()) {
        instructionLines.push(`Preferovaný názov dnešného učiva: ${body.title.trim()}`);
      }
      if (body.subjectCode?.trim()) {
        instructionLines.push(`Predmet zo Sophiinho rozvrhu: ${body.subjectCode.trim()}`);
      }
      if (body.unitTitle?.trim()) {
        instructionLines.push(`Patrí do tematického celku z EduPage: ${body.unitTitle.trim()}`);
      }
      if (body.focusNote?.trim()) {
        instructionLines.push(`Poznámka od mamy / Sophie: ${body.focusNote.trim()}`);
      }
      parts.push({ text: instructionLines.join('\n') });

      for (const att of attachments) {
        if (att.dataBase64 && ALLOWED_INLINE_MIMES.has(att.mimeType)) {
          parts.push({ text: `--- Príloha zo zošita: ${att.name} (${att.mimeType}) ---` });
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.dataBase64,
            },
          });
        } else if (att.textContent && att.textContent.trim().length > 0) {
          parts.push({
            text: `--- Textová príloha: ${att.name} ---\n${att.textContent.slice(0, 40000)}`,
          });
        }
      }

      if (pastedText.length > 0) {
        parts.push({
          text: `--- Vložené poznámky ---\n${pastedText.slice(0, 40000)}`,
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            systemInstruction:
              'Si trpezlivá a empatická slovenská špeciálna pedagogička a lektorka pre 14-ročnú Sophiu (8.C), ktorá má dyskalkúliu. ' +
              'Z fotiek zo zošita tvoríš presný učebný plán na doma, zrozumiteľné poznámky s mikrokrokmi, kartičky, testy a doplňovačky. ' +
              'Nikdy nevymýšľaj učivo mimo priložených fotiek a textu. Píš priateľsky, jasne a povzbudivo po slovensky.',
            responseMimeType: 'application/json',
            responseSchema: studyPackSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        }),
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Model nevrátil žiadny obsah. Skontroluj prosím čitateľnosť fotky a skús znova.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ pack: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. Dyscalculia-aware, strictly notebook-grounded Slovak tutor for Sophia
  app.post('/api/tutor/chat', async (req, res) => {
    try {
      const body = req.body as {
        packTitle?: string;
        packSubject?: string;
        sourceSections?: Array<{ label: string; excerpt: string }>;
        keyPoints?: Array<{ heading: string; explanation: string; stepByStep?: string[] }>;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        userMessage?: string;
      };

      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
      if (!userMessage) {
        return res.status(400).json({ error: 'Napíš prosím svoju otázku.' });
      }

      const sectionsText = (body.sourceSections ?? [])
        .map((s) => `[${s.label}]\n${s.excerpt}`)
        .join('\n\n');
      const pointsText = (body.keyPoints ?? [])
        .map((k) => {
          const steps = k.stepByStep?.length ? `\n  Kroky: ${k.stepByStep.join(' -> ')}` : '';
          return `- ${k.heading}: ${k.explanation}${steps}`;
        })
        .join('\n');

      const historyText = (body.history ?? [])
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'Sophia' : 'Doučovateľka'}: ${m.content}`)
        .join('\n');

      const prompt = [
        `PREDMET: ${body.packSubject ?? 'Školské učivo'}`,
        `NÁZOV BALÍČKA: ${body.packTitle ?? 'Poznámky zo zošita'}`,
        '',
        '=== ZDROJOVÉ PRÍLOHY ZO ZOŠITA (JEDINÝ POVOLENÝ ZDROJ FAKTOV) ===',
        sectionsText || 'Nie sú dostupné podrobné odseky.',
        '',
        '=== KĽÚČOVÉ BODY ===',
        pointsText || 'Nie sú uvedené.',
        '',
        historyText ? `=== DOTERAJŠÍ ROZHOVOR ===\n${historyText}\n` : '',
        `NOVÁ SPRÁVA OD SOPHIE: ${userMessage}`,
      ].join('\n');

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Si láskavá, trpezlivá slovenská doučovateľka pre 14-ročnú Sophiu (8.C), ktorá má dyskalkúliu. ' +
              'Oslovuj ju občas priateľsky menom Sophia, tykaj jej a nikdy ju nestresuj ani nehodnoť prísne. ' +
              'PRI DYSKALKÚLII: Vždy vysvetľuj po 1 malom očíslovanom kroku, nepoužívaj dlhé steny textu ani zložité vzorce bez slovného vysvetlenia, a pri číslach použi konkrétnu predstavu z bežného života. ' +
              'ZÁKLADNÉ PRAVIDLO: Odpovedaj VÝHRADNE podľa sekcie ZDROJOVÉ PRÍLOHY ZO ZOŠITA. Ak sa opýta na niečo mimo príloh, milo povedz: „Sophia, toto vo tvojom zošite nemáš, takže sa tým teraz nemusíš trápiť.“ ' +
              'Keď chce skúšať, polož vždy iba 1 jasnú otázku a pochváľ každú snahu.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({ error: 'Nepodarilo sa získať odpoveď. Skús to prosím znova.' });
      }

      return res.json({ reply });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 4. Personal AI Teacher for Sophia (8.C, dyscalculia-friendly) grounded in her EduPage units, notebooks & optional exercise photo
  app.post('/api/teacher/chat', async (req, res) => {
    try {
      const body = req.body as {
        subjectCode?: string;
        subjectName?: string;
        teachingMode?: 'explain' | 'practice' | 'homework' | 'quiz';
        selectedUnit?: {
          title: string;
          summary: string;
          lessons: string[];
        };
        linkedPack?: {
          title: string;
          summary: string;
          sourceSections: Array<{ label: string; excerpt: string }>;
        };
        imageAttachment?: {
          name: string;
          mimeType: string;
          dataBase64: string;
        };
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        userMessage?: string;
      };

      const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : '';
      const hasImage = Boolean(
        body.imageAttachment?.dataBase64 &&
          ALLOWED_INLINE_MIMES.has(body.imageAttachment.mimeType),
      );

      if (!userMessage && !hasImage) {
        return res.status(400).json({
          error: 'Napíš prosím otázku alebo prilož fotku príkladu zo zošita.',
        });
      }

      const modeInstructions: Record<string, string> = {
        explain:
          'REŽIM VYSVETLENIA: Vysvetli látku úplne pokojne a jasne po malých očíslovaných krokoch (1 krok = 1 myšlienka alebo 1 malá operácia). Pridaj konkrétnu predstavu z bežného života.',
        practice:
          'REŽIM PRECVIČOVANIA: Daj Sophii vždy iba JEDEN malý, zvládnuteľný príklad s jednoduchými číslami a počkaj na jej odpoveď. Keď odpovie, pochváľ jej snahu a jemne ju naveď k ďalšiemu kroku.',
        homework:
          'REŽIM POMOCI S ÚLOHOU: Nevypíš jej len hotový výsledok bez vysvetlenia. Rozdeľ úlohu na mikrokroky, ukáž prvý krok a nechaj ju skúsiť ďalší, aby sa to naozaj naučila.',
        quiz:
          'REŽIM SKÚŠANIA: Polož vždy iba 1 jasnú otázku z vybraného celku alebo zošita (bez stresu a bez časomiery). Po odpovedi daj milú spätnú väzbu a ponúkni ďalšiu otázku.',
      };

      const contextBlocks: string[] = [
        `ŽIAČKA: Sophia Danielová, 14 rokov, 8.C (ZŠ Dudova 2, Bratislava), má dyskalkúliu.`,
        `VYBRANÝ PREDMET: ${body.subjectName ?? 'Matematika'} (${body.subjectCode ?? 'MAT'})`,
        modeInstructions[body.teachingMode ?? 'explain'] ?? modeInstructions.explain,
      ];

      if (body.selectedUnit?.title) {
        const lessonsPreview = (body.selectedUnit.lessons ?? []).slice(0, 18).join('\n- ');
        contextBlocks.push(
          `\n=== AKTUÁLNY TEMATICKÝ CELOK Z EDUPAGE ===\nNázov: ${body.selectedUnit.title}\nZhrnutie: ${body.selectedUnit.summary}\nPreberané hodiny:\n- ${lessonsPreview}`,
        );
      }

      if (body.linkedPack?.title) {
        const sectionsPreview = (body.linkedPack.sourceSections ?? [])
          .slice(0, 8)
          .map((s) => `[${s.label}] ${s.excerpt}`)
          .join('\n');
        contextBlocks.push(
          `\n=== POZNÁMKY ZO SOPHIINHO ZOŠITA (${body.linkedPack.title}) ===\n${sectionsPreview || body.linkedPack.summary}`,
        );
      }

      const historyText = (body.history ?? [])
        .slice(-10)
        .map((m) => `${m.role === 'user' ? 'Sophia' : 'Učiteľ'}: ${m.content}`)
        .join('\n');

      if (historyText) {
        contextBlocks.push(`\n=== DOTERAJŠÍ ROZHOVOR ===\n${historyText}`);
      }

      contextBlocks.push(
        `\nNOVÁ SPRÁVA OD SOPHIE: ${userMessage || 'Pozri prosím na priloženú fotku príkladu a pomôž mi s ňou krok za krokom.'}`,
      );

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [{ text: contextBlocks.join('\n') }];

      if (hasImage && body.imageAttachment) {
        parts.push({
          text: `--- Priložená fotka od Sophie (${body.imageAttachment.name}) ---`,
        });
        parts.push({
          inlineData: {
            mimeType: body.imageAttachment.mimeType,
            data: body.imageAttachment.dataBase64,
          },
        });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            systemInstruction:
              'Si láskavý, trpezlivý slovenský učiteľ a osobný doučovateľ pre 14-ročnú Sophiu (8.C), ktorá má dyskalkúliu. ' +
              'Komunikuj výhradne prirodzenou, povzbudivou slovenčinou s bezchybnou diakritikou. Tykaj jej a občas ju milo oslov Sophia. ' +
              'ZLATÉ PRAVIDLÁ PRE DYSKALKÚLIU:\n' +
              '1. Píš stručne a prehľadne — žiadne dlhé bloky textu. Každý výpočet rozdeľ na očíslované kroky (Krok 1, Krok 2...), pričom v 1 kroku je iba 1 jednoduchá operácia.\n' +
              '2. Každý znak, znamienko alebo premennú prelož do slov (napr. „3x znamená tri rovnaké balíčky x“, „mínus pred zátvorkou otočí znamienka vnútri“).\n' +
              '3. Používaj konkrétne vizuálne prirovnania z bežného života (peniaze, teplota na teplomere, schody, dieliky pizze).\n' +
              '4. Nikdy Sophiu nestresuj, nevyčítaj chyby a vždy pochváľ pokus aj správny medzikrok.\n' +
              '5. Drž sa presne úrovne 8. ročníka ZŠ na Slovensku a prednostne nadväzuj na jej vybraný tematický celok z EduPage alebo priložené poznámky zo zošita.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      const reply = (response.text ?? '').trim();
      if (!reply) {
        return res.status(502).json({
          error: 'Učiteľ teraz nevrátil žiadnu odpoveď. Skús to prosím ešte raz.',
        });
      }

      return res.json({ reply });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Študovňa (Sophia 8.C) server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
