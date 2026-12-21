import {UiIcon} from './icons/UiIcon';
import {useI18n} from './i18n';
import { useEffect, useMemo, useState } from "react";
import {
  BIBLE_BOOKS,
  chapterCountForBook,
  loadBiblePassage,
  loadBibleTranslations,
  searchBibleBooks,
  type BiblePassage,
  type BibleTranslation,
} from "./bible/provider";
import { numberSuggestions } from "./release55Model";

/** Ökumenische Fassung des Vaterunsers (1970), wie sie in evangelischen und katholischen Gottesdiensten gebetet wird. */
export const LORDS_PRAYER:BiblePassage={reference:"Vaterunser",translation:"Ökumenische Fassung",verses:[
  "Vater unser im Himmel,","geheiligt werde dein Name.","Dein Reich komme.","Dein Wille geschehe,","wie im Himmel, so auf Erden.",
  "Unser tägliches Brot gib uns heute.","Und vergib uns unsere Schuld,","wie auch wir vergeben unsern Schuldigern.",
  "Und führe uns nicht in Versuchung,","sondern erlöse uns von dem Bösen.","Denn dein ist das Reich und die Kraft","und die Herrlichkeit in Ewigkeit.","Amen.",
].map(text=>({number:0,text}))};

export function BibleTextDialog({
  close,
  onShow,
  initialTranslation = "glm",
  allowTranslationChange = true,
}: {
  close: () => void;
  onShow: (value: {
    reference: string;
    text: string;
    translation: string;
  }) => void;
  initialTranslation?: string;
  allowTranslationChange?: boolean;
}) {
  const {tx}=useI18n();
  const [translation, setTranslation] = useState(initialTranslation),
    [translationQuery, setTranslationQuery] = useState(""),
    [translations, setTranslations] = useState<BibleTranslation[]>([]),
    [book, setBook] = useState("John"),
    [bookQuery, setBookQuery] = useState(""),
    [chapter, setChapter] = useState(3),
    [fromVerse, setFromVerse] = useState(16),
    [toVerse, setToVerse] = useState(16),
    [passage, setPassage] = useState<BiblePassage | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const selectedBook =
      BIBLE_BOOKS.find((entry) => entry.id === book) ?? BIBLE_BOOKS[42],
    filtered = useMemo(() => searchBibleBooks(bookQuery), [bookQuery]),
    oldBooks = filtered.filter((entry) => entry.testament === "old"),
    newBooks = filtered.filter((entry) => entry.testament === "new"),
    translationMatches = useMemo(() => {
      const needle = translationQuery.trim().toLocaleLowerCase("de");
      return translations
        .filter(
          (entry) =>
            !needle ||
            `${entry.name} ${entry.language} ${entry.id}`
              .toLocaleLowerCase("de")
              .includes(needle),
        )
        .slice(0, 120);
    }, [translationQuery, translations]),
    translationGroups = useMemo(() => {
      const groups = new Map<string, BibleTranslation[]>();
      for (const entry of translationMatches) {
        const language = entry.language || tx("Weitere Sprachen");
        groups.set(language, [...(groups.get(language) ?? []), entry]);
      }
      return groups;
    }, [translationMatches,tx]),
    maxChapter = chapterCountForBook(book),
    chapters = numberSuggestions(maxChapter),
    verses = numberSuggestions(176);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [close]);
  useEffect(() => {
    let active = true;
    void loadBibleTranslations().then((items) => {
      if (active && items.length) {
        setTranslations(items);
        if (!items.some((item) => item.id === translation))
          setTranslation(items[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (chapter > maxChapter) setChapter(maxChapter);
  }, [book, maxChapter, chapter]);
  useEffect(() => {
    setPassage(null);
    setError("");
  }, [translation, book, chapter, fromVerse, toVerse]);
  const preview = async () => {
    setLoading(true);
    setError("");
    try {
      setPassage(
        await loadBiblePassage({
          translation,
          book,
          bookLabel: selectedBook.name,
          chapter: Math.max(1, chapter),
          fromVerse: Math.max(1, fromVerse),
          toVerse: Math.max(fromVerse, toVerse),
        }),
      );
    } catch (reason) {
      setPassage(null);
      setError(
        reason instanceof Error && reason.message.startsWith("BIBLE_PROVIDER_")
          ? "Der Bibeltextdienst ist momentan nicht erreichbar. Prüfe die Internetverbindung und versuche es erneut."
          : "Für diese Bibelstelle wurde kein Text gefunden. Prüfe Buch, Kapitel und Verse.",
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div
      className="modal-backdrop bible-dialog-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        className="bible-text-dialog bible-text-dialog-v58"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bible-dialog-title"
      >
        <header>
          <div>
            <small>{tx("MAIN-SCHNELLANZEIGE")}</small>
            <h2 id="bible-dialog-title">{tx("Bibeltext einblenden")}</h2>
          </div>
          <button onClick={close} aria-label={tx("Schließen")}>
            ×
          </button>
        </header>
        <div className="bible-dialog-body">
          <section className="bible-reference-fields">
            {allowTranslationChange && <label>
              {tx("Übersetzung suchen")}<input
                value={translationQuery}
                onChange={(event) => setTranslationQuery(event.target.value)}
                placeholder={tx("Name, Sprache oder Kürzel")}
              />
            </label>}
            {allowTranslationChange && <label>
              {tx("Übersetzung")}<select
                value={translation}
                onChange={(event) => setTranslation(event.target.value)}
              >
                {[...translationGroups].map(([language, entries]) => (
                  <optgroup key={language} label={language}>
                    {entries.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <small>{translations.length} {" "}{tx("verfügbare Ausgaben")}</small>
            </label>}
            <label>
              {tx("Buch suchen")}<input
                autoFocus
                spellCheck
                value={bookQuery}
                onChange={(event) => setBookQuery(event.target.value)}
                placeholder={tx("z. B. Johannes oder Joh")}
              />
            </label>
            <label>
              {tx("Buch")}<select
                className="bible-book-box"
                size={7}
                value={book}
                onChange={(event) => {
                  setBook(event.target.value);
                  setBookQuery("");
                }}
              >
                <optgroup label={tx("Altes Testament")}>
                  {oldBooks.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={tx("Neues Testament")}>
                  {newBooks.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <small className="bible-testament-hint">
              {tx("Ausgewählt:")}{" "}
              {selectedBook.testament === "old"
                ? tx("Altes Testament")
                : tx("Neues Testament")}
            </small>
            <div className="bible-number-fields">
              <label>
                {tx("Kapitel")}<input
                  type="number"
                  list="bible-chapters"
                  min="1"
                  max={maxChapter}
                  value={chapter}
                  onChange={(event) => setChapter(Number(event.target.value))}
                />
                <datalist id="bible-chapters">
                  {chapters.map((value) => (
                    <option key={value} value={value} />
                  ))}
                </datalist>
              </label>
              <label>
                {tx("Vers von")}<input
                  type="number"
                  list="bible-verses"
                  min="1"
                  max="176"
                  value={fromVerse}
                  onChange={(event) => setFromVerse(Number(event.target.value))}
                />
              </label>
              <label>
                {tx("Vers bis")}<input
                  type="number"
                  list="bible-verses"
                  min={fromVerse}
                  max="176"
                  value={toVerse}
                  onChange={(event) => setToVerse(Number(event.target.value))}
                />
                <datalist id="bible-verses">
                  {verses.map((value) => (
                    <option key={value} value={value} />
                  ))}
                </datalist>
              </label>
            </div>
            <small>
              {tx("Kapitel 1–")}{maxChapter}{tx("; Verse werden beim Laden geprüft.")}</small>
            <button
              type="button"
              className="bible-lords-prayer-button"
              disabled={loading}
              onClick={() => {setError("");setPassage(LORDS_PRAYER);}}
            >
              {tx("Vaterunser einblenden")}
            </button>
            <button
              className="primary bible-preview-button"
              disabled={loading}
              onClick={() => void preview()}
            >
              {loading ? tx("TEXT WIRD GELADEN …") : tx("BIBELTEXT LADEN")}
            </button>
          </section>
          <section className="bible-passage-preview" aria-live="polite">
            <header>
              <b>{tx("Vorschau")}</b>
              {passage && <small>{passage.translation}</small>}
            </header>
            {loading ? (
              <div className="bible-loading">
                <i />
                <span>{tx("Bibelstelle wird geladen …")}</span>
              </div>
            ) : error ? (
              <div className="bible-error">
                <UiIcon name="error" />
                <p>{tx(error)}</p>
                <button onClick={() => void preview()}>{tx("Erneut versuchen")}</button>
              </div>
            ) : passage ? (
              <>
                <h3>{passage.reference}</h3>
                <div>
                  {passage.verses.map((verse) => (
                    <p key={`${verse.number}-${verse.text}`}>
                      {verse.number>0&&<sup>{verse.number}</sup>}
                      {verse.text}
                    </p>
                  ))}
                </div>
              </>
            ) : (
              <div className="bible-empty">
                <UiIcon name="menu_book" />
                <p>
                  {tx("Wähle eine Bibelstelle und lade den Text für die Vorschau.")}</p>
              </div>
            )}
          </section>
        </div>
        <footer>
          <small>
            {tx("Der Text wird temporär über MAIN gelegt. Die laufende Folie bleibt erhalten.")}</small>
          <div>
            <button onClick={close}>{tx("ABBRECHEN")}</button>
            <button
              className="primary"
              disabled={!passage || loading}
              onClick={() =>
                passage &&
                onShow({
                  reference: passage.reference,
                  text: passage.verses
                    .map((verse) => verse.number>0?`${verse.number} ${verse.text}`:verse.text)
                    .join("\n"),
                  translation: passage.translation,
                })
              }
            >
              {tx("AUF MAIN ANZEIGEN")}</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
