// Tras empaquetar: que lo que se publica pese lo que se compiló. El CLI de botzcore vuelve a pasar el código, y una vez lo dejó con todo dos veces.
const [made, sent] = ['built/ui.js', 'dist/ui.js'].map((path) => Bun.file(path).size);
if (sent > made * 1.1) throw new Error(`dist/ui.js pesa ${sent} y se compilaron ${made}: algo se ha copiado dos veces.`);
console.log(`ui.js: ${(sent / 1e6).toFixed(2)} MB.`);
