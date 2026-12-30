/* ТайпРаш — раскладки клавиатуры, пальцы, соперники и звания */

const KEY_ROWS = [
  [
    { code: 'Backquote', en: ['`', '~'], ru: ['ё', 'Ё'], finger: 'l-pinky' },
    { code: 'Digit1', en: ['1', '!'], ru: ['1', '!'], finger: 'l-pinky' },
    { code: 'Digit2', en: ['2', '@'], ru: ['2', '"'], finger: 'l-ring' },
    { code: 'Digit3', en: ['3', '#'], ru: ['3', '№'], finger: 'l-middle' },
    { code: 'Digit4', en: ['4', '$'], ru: ['4', ';'], finger: 'l-index' },
    { code: 'Digit5', en: ['5', '%'], ru: ['5', '%'], finger: 'l-index' },
    { code: 'Digit6', en: ['6', '^'], ru: ['6', ':'], finger: 'r-index' },
    { code: 'Digit7', en: ['7', '&'], ru: ['7', '?'], finger: 'r-index' },
    { code: 'Digit8', en: ['8', '*'], ru: ['8', '*'], finger: 'r-middle' },
    { code: 'Digit9', en: ['9', '('], ru: ['9', '('], finger: 'r-ring' },
    { code: 'Digit0', en: ['0', ')'], ru: ['0', ')'], finger: 'r-pinky' },
    { code: 'Minus', en: ['-', '_'], ru: ['-', '_'], finger: 'r-pinky' },
    { code: 'Equal', en: ['=', '+'], ru: ['=', '+'], finger: 'r-pinky' },
    { code: 'Backspace', w: 2, special: 'backspace', finger: 'r-pinky' }
  ],
  [
    { code: 'Tab', w: 1.5, special: 'tab', finger: 'l-pinky' },
    { code: 'KeyQ', en: ['q', 'Q'], ru: ['й', 'Й'], finger: 'l-pinky' },
    { code: 'KeyW', en: ['w', 'W'], ru: ['ц', 'Ц'], finger: 'l-ring' },
    { code: 'KeyE', en: ['e', 'E'], ru: ['у', 'У'], finger: 'l-middle' },
    { code: 'KeyR', en: ['r', 'R'], ru: ['к', 'К'], finger: 'l-index' },
    { code: 'KeyT', en: ['t', 'T'], ru: ['е', 'Е'], finger: 'l-index' },
    { code: 'KeyY', en: ['y', 'Y'], ru: ['н', 'Н'], finger: 'r-index' },
    { code: 'KeyU', en: ['u', 'U'], ru: ['г', 'Г'], finger: 'r-index' },
    { code: 'KeyI', en: ['i', 'I'], ru: ['ш', 'Ш'], finger: 'r-middle' },
    { code: 'KeyO', en: ['o', 'O'], ru: ['щ', 'Щ'], finger: 'r-ring' },
    { code: 'KeyP', en: ['p', 'P'], ru: ['з', 'З'], finger: 'r-pinky' },
    { code: 'BracketLeft', en: ['[', '{'], ru: ['х', 'Х'], finger: 'r-pinky' },
    { code: 'BracketRight', en: [']', '}'], ru: ['ъ', 'Ъ'], finger: 'r-pinky' },
    { code: 'Backslash', w: 1.5, en: ['\\', '|'], ru: ['\\', '|'], finger: 'r-pinky' }
  ],
  [
    { code: 'CapsLock', w: 1.75, special: 'caps', finger: 'l-pinky' },
    { code: 'KeyA', en: ['a', 'A'], ru: ['ф', 'Ф'], finger: 'l-pinky' },
    { code: 'KeyS', en: ['s', 'S'], ru: ['ы', 'Ы'], finger: 'l-ring' },
    { code: 'KeyD', en: ['d', 'D'], ru: ['в', 'В'], finger: 'l-middle' },
    { code: 'KeyF', en: ['f', 'F'], ru: ['а', 'А'], finger: 'l-index' },
    { code: 'KeyG', en: ['g', 'G'], ru: ['п', 'П'], finger: 'l-index' },
    { code: 'KeyH', en: ['h', 'H'], ru: ['р', 'Р'], finger: 'r-index' },
    { code: 'KeyJ', en: ['j', 'J'], ru: ['о', 'О'], finger: 'r-index' },
    { code: 'KeyK', en: ['k', 'K'], ru: ['л', 'Л'], finger: 'r-middle' },
    { code: 'KeyL', en: ['l', 'L'], ru: ['д', 'Д'], finger: 'r-ring' },
    { code: 'Semicolon', en: [';', ':'], ru: ['ж', 'Ж'], finger: 'r-pinky' },
    { code: 'Quote', en: ["'", '"'], ru: ['э', 'Э'], finger: 'r-pinky' },
    { code: 'Enter', w: 2.25, special: 'enter', finger: 'r-pinky' }
  ],
  [
    { code: 'ShiftLeft', w: 2.25, special: 'shift', finger: 'l-pinky' },
    { code: 'KeyZ', en: ['z', 'Z'], ru: ['я', 'Я'], finger: 'l-pinky' },
    { code: 'KeyX', en: ['x', 'X'], ru: ['ч', 'Ч'], finger: 'l-ring' },
    { code: 'KeyC', en: ['c', 'C'], ru: ['с', 'С'], finger: 'l-middle' },
    { code: 'KeyV', en: ['v', 'V'], ru: ['м', 'М'], finger: 'l-index' },
    { code: 'KeyB', en: ['b', 'B'], ru: ['и', 'И'], finger: 'l-index' },
    { code: 'KeyN', en: ['n', 'N'], ru: ['т', 'Т'], finger: 'r-index' },
    { code: 'KeyM', en: ['m', 'M'], ru: ['ь', 'Ь'], finger: 'r-index' },
    { code: 'Comma', en: [',', '<'], ru: ['б', 'Б'], finger: 'r-middle' },
    { code: 'Period', en: ['.', '>'], ru: ['ю', 'Ю'], finger: 'r-ring' },
    { code: 'Slash', en: ['/', '?'], ru: ['.', ','], finger: 'r-pinky' },
    { code: 'ShiftRight', w: 2.75, special: 'shift', finger: 'r-pinky' }
  ],
  [
    { code: 'Space', w: 6, special: 'space', finger: 'thumb' }
  ]
];

const FINGER_NAMES = {
  'l-pinky': 'мизинец левой руки',
  'l-ring': 'безымянный палец левой руки',
  'l-middle': 'средний палец левой руки',
  'l-index': 'указательный палец левой руки',
  'thumb': 'большой палец',
  'r-index': 'указательный палец правой руки',
  'r-middle': 'средний палец правой руки',
  'r-ring': 'безымянный палец правой руки',
  'r-pinky': 'мизинец правой руки'
};

const FINGER_COLORS = {
  'l-pinky': '#f472b6',
  'l-ring': '#fb923c',
  'l-middle': '#fde047',
  'l-index': '#4ade80',
  'thumb': '#c084fc',
  'r-index': '#38bdf8',
  'r-middle': '#2dd4bf',
  'r-ring': '#818cf8',
  'r-pinky': '#fb7185'
};

const BOTS = {
  easy: { name: 'Улитка', icon: '🐢', cpm: 85 },
  medium: { name: 'Заяц', icon: '🐇', cpm: 150 },
  hard: { name: 'Леопард', icon: '🐆', cpm: 220 }
};

const RANKS = [
  { level: 17, name: 'Кибер-печатник', icon: '🛸' },
  { level: 12, name: 'Мастер клавиш', icon: '👑' },
  { level: 8, name: 'Быстрый набор', icon: '⚡' },
  { level: 5, name: 'Уверенная печать', icon: '🎯' },
  { level: 3, name: 'Ученик', icon: '📗' },
  { level: 1, name: 'Новичок', icon: '🌱' }
];

const LANG_LABELS = { ru: 'Русский', en: 'English', mix: 'Микс' };
const LANG_SHORT = { ru: 'РУС', en: 'ENG', mix: 'МИКС' };
const TEXT_MODE_LABELS = { words: 'Слова', phrases: 'Фразы' };
