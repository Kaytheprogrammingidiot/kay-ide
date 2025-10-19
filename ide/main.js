self.MonacoEnvironment = {
  getWorkerUrl: function (_, label) {
    return `data:text/javascript;charset=utf-8,importScripts('https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/base/worker/workerMain.js');`;
  }
};

require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } });

require(['vs/editor/editor.main'], function () {
  const container = document.getElementById('container');
  const languageSelect = document.getElementById('language-select');
  const openBtn = document.getElementById('open-btn');
  const saveBtn = document.getElementById('save-btn');

  container.innerText = '';
  let fileHandle = null;

  const hashLang = window.location.hash.replace('#', '').toLowerCase();
  if (['planetlang', 'rx5', 'dbe'].includes(hashLang)) {
    languageSelect.value = hashLang;
  }

  monaco.languages.register({ id: 'planetlang' });
  monaco.languages.setMonarchTokensProvider('planetlang', {
    tokenizer: {
      root: [
        [/\b(new|setTextureOf|setPositionOf|setSizeOf|propertiesOf|switchBackgroundImgTo|remove)\b/, 'keyword'],
        [/\b(Planet|Object|Background)\b/, 'type'],
        [/[a-zA-Z_][\w]*\s*(?=\()/, 'function'],
        [/[a-zA-Z_][\w]*/, 'identifier'],
        [/(https?:\/\/[^\s;]+)/, 'string.link'],
        [/\b\d+%?\b/, 'number'],
        [/[{}();:,]/, 'delimiter'],
        [/\/\/.*/, 'comment'],
      ]
    }
  });

  monaco.languages.register({ id: 'rx5' });
  monaco.languages.setMonarchTokensProvider('rx5', {
    tokenizer: {
      root: [
        [/\ballow\b/, 'keyword'],
        [/\bimport\b/, 'keyword'],
        [/\binto\b/, 'keyword'],
        [/\bmethod\.(create|disable)\b/, 'function'],
        [/\bvoid\b/, 'keyword'],
        [/\bflow\b/, 'keyword'],
        [/\breact5\.register\.id\b/, 'type'],
        [/\br\.[a-zA-Z_][\w]*/, 'variable'],
        [/\bi\b/, 'variable'],
        [/[a-zA-Z_][\w]*/, 'identifier'],
        [/"[^"]*"/, 'string'],
        [/[{}();:,]/, 'delimiter'],
      ]
    }
  });

  monaco.languages.register({ id: 'dbe' });
  monaco.languages.setMonarchTokensProvider('dbe', {
    tokenizer: {
      root: [
        [/\bsongurl\b/, 'keyword'],
        [/\b(wait|tracker|bullet|spin|lazer|scythe1|scythe2|flip|inv|goto|zoom|res|left|right|end)\b/, 'function'],
        [/\btext(?:\.color|\.hide)?\b/, 'type'],
        [/\b\d+(\.\d+)?\b/, 'number'],
        [/"[^"]*"|'[^']*'/, 'string'],
        [/\(.*?\)/, 'delimiter'],
        [/(https?:\/\/[^\s)]+)/, 'string.link'],
      ]
    }
  });

  monaco.editor.defineTheme('react5-night', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'C792EA', fontStyle: 'bold' },
      { token: 'type', foreground: '82AAFF' },
      { token: 'function', foreground: 'FFCB6B' },
      { token: 'variable', foreground: 'F07178' },
      { token: 'identifier', foreground: 'D0D0D0' },
      { token: 'string', foreground: 'C3E88D' },
      { token: 'string.link', foreground: 'C3E88D', fontStyle: 'underline' },
      { token: 'number', foreground: 'F78C6C' },
      { token: 'delimiter', foreground: '89DDFF' },
      { token: 'comment', foreground: '546E7A', fontStyle: 'italic' }
    ],
    colors: {
      'editor.background': '#1A1B26',
      'editor.foreground': '#D0D0D0',
      'editorLineNumber.foreground': '#44475a',
      'editorCursor.foreground': '#FFCB6B',
      'editorIndentGuide.background': '#2E2E3E',
      'editor.selectionBackground': '#414868',
      'editor.lineHighlightBackground': '#2A2B3C'
    }
  });

  const initialCode = {
    planetlang: `new Object:objecttest;
setPositionOf(Object, with id "objecttest") {
    x: 0,
    y: -50,
};`,
    rx5: `allow r import "react5-db"

r.player method.disable(allow i import "urpg-idle-anim", into {
    disabling: i;
});

void flow {
    react5.register.id: kay-no-idle
}`,
    dbe: `songurl(https://yyf.mubilop.com/file/7d8ecd72/645631_Lunar-Abyss.mp3)
wait(1)
tracker(1)
bullet(2)
spin(250)
lazer()
text(Level - Kay)
end()`
  };

  const selectedLang = languageSelect.value;
  const model = monaco.editor.createModel(initialCode[selectedLang], selectedLang);
  const editor = monaco.editor.create(container, {
    model,
    theme: 'react5-night',
    fontSize: 14,
    automaticLayout: true
  });

  languageSelect.addEventListener('change', () => {
    const lang = languageSelect.value;
    const oldModel = editor.getModel();
    const newModel = monaco.editor.createModel(initialCode[lang] || '', lang);
    editor.setModel(newModel);
    oldModel.dispose();
    fileHandle = null;
  });

  openBtn.addEventListener('click', async () => {
    try {
      [fileHandle] = await window.showOpenFilePicker();
      const file = await fileHandle.getFile();
      const content = await file.text();

      const ext = file.name.split('.').pop().toLowerCase();
      let lang = 'planetlang';
      if (ext === 'rx5') lang = 'rx5';
      else if (ext === 'dbc') lang = 'dbe';

      languageSelect.value = lang;

      const oldModel = editor.getModel();
      const newModel = monaco.editor.createModel(content, lang);
      editor.setModel(newModel);
      monaco.editor.setModelLanguage(newModel, lang);
      oldModel.dispose();

      console.log('✅ File loaded:', file.name);
    } catch (err) {
      console.error('❌ File open failed:', err);
      alert('Could not load file. Try a plain text file.');
    }
  });

  saveBtn.addEventListener('click', async () => {
    const content = editor.getValue();
    const lang = languageSelect.value;

    try {
      if (fileHandle) {
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
        console.log('✅ File saved');
      } else {
        const blob = new Blob([content], { type: 'text/plain' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `script.${lang}.txt`;
        link.click();
        URL.revokeObjectURL(link.href);
        console.log('⬇️ Fallback download triggered');
      }
    } catch (err) {
      alert('Failed to save file.');
      console.error(err);
    }
  });
});