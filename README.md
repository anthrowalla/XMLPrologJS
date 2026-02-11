# XMLProlog 2004 - JavaScript Edition

<div align="center">

![XMLProlog](https://img.shields.io/badge/Prolog-Interpreter-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow)
![XML](https://img.shields.io/badge/XML-Processing-green)
![License](https://img.shields.io/badge/License-MIT-orange)

**A modern JavaScript port of the classic XMLProlog 2004 Java applet**

[Features](#features) • [Demo](#demo) • [Usage](#usage) • [API](#api) • [Browser Support](#browser-support)

</div>

---

## Overview

XMLProlog 2004 JS is a complete JavaScript port of the original Java XMLProlog applet (1999-2002). It's a fully-featured Prolog interpreter with integrated XML processing capabilities, originally designed for computational linguistics and Tibetan Buddhist text analysis.

### Why JavaScript?

- ✅ **No Java required** - Runs in any modern browser
- ✅ **Zero dependencies** - Pure vanilla JavaScript
- ✅ **Modern UI** - Responsive design with clean aesthetics
- ✅ **Easy deployment** - Simple static files, no build process
- ✅ **Fast execution** - V8 engine optimization

---

## Features

### Prolog Engine
- ✅ Complete Prolog interpreter with unification & backtracking
- ✅ Support for variables, functors, lists, and clauses
- ✅ Built-in predicates for I/O, control flow, math, and database operations
- ✅ Multi-solution finding with interactive "More?" button
- ✅ Tracing mode for debugging

### XML Processing
- ✅ Parse XML documents into Prolog terms with `xmlparse/2`
- ✅ Query XML using Prolog's pattern matching
- ✅ Handle elements, attributes, and text content
- ✅ Perfect for document analysis and computational linguistics

### Built-in Predicates

| Category | Predicates |
|----------|------------|
| **I/O** | `print/1`, `write/1`, `nl/0` |
| **Control** | `call/1`, `once/1`, `not/1`, `if/3`, `cut/0` |
| **Database** | `assert/1`, `retract/1`, `retractall/1` |
| **Math** | `add/3`, `subtract/3`, `multiply/3`, `divide/3`, `power/3` |
| **String** | `concat/2` |
| **XML** | `xmlparse/2` |

---

## Demo

### Quick Start

1. **Open the application**
   - Simply open `index.html` in your browser
   - Or run with a local server (recommended for XML features)

2. **Enter your Prolog program**
   - Type or paste Prolog code in the Program textarea
   - Click "Consult" to load the program

3. **Run queries**
   - Enter a query in the Query textarea
   - Click "Run Query" to execute
   - Click "More?" for additional solutions

### Sample Program

```prolog
% Family relationships
parent(tom, bob).
parent(tom, liz).
parent(bob, pat).

% Rules
child(X, Y) :- parent(Y, X).
grandparent(X, Y) :- parent(X, Z), parent(Z, Y).
```

### Sample Query

```prolog
child(Who, tom).
```

**Result:**
```
Who = bob ;
Who = liz
```

---

## Usage

### Running with a Local Server

For XML file loading, run with a local server:

```bash
# Python 3
python -m http.server 8000

# Node.js
npx http-server

# PHP
php -S localhost:8000
```

Then visit: `http://localhost:8000`

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | Run query |
| `Escape` | Clear results |
| `F1` | Load sample data |

### XML Processing Example

```prolog
% Load XML file
loadx(X) :- xmlparse("test.xml", X).

% Process elements
procdoc([text(Content)|Rest], State) :-
    write(Content),
    procdoc(Rest, State).

% Run
:- loadx(Doc), procdoc(Doc, true).
```

---

## API

### Global API (`window.XMLPrologApp`)

```javascript
// Run a query
XMLPrologApp.runQuery();

// Consult (reload) the program
XMLPrologApp.consult();

// Clear results
XMLPrologApp.clear();

// Load sample data
XMLPrologApp.loadSample();

// Load XML file
await XMLPrologApp.loadXML('filename.xml');

// Load XML from File object
await XMLPrologApp.loadXMLFromFile(fileObject);

// Get current engine
const engine = XMLPrologApp.getEngine();

// Get current database
const db = XMLPrologApp.getDatabase();
```

---

## File Structure

```
XMLPrologJS/
├── index.html          # Main HTML interface
├── styles.css          # Modern styling
├── io.js              # I/O handling
├── term.js            # Prolog term representation
├── termList.js        # Linked list structures
├── parseString.js     # Prolog parser
├── xmlHandler.js      # XML to Prolog converter
├── engine.js          # Prolog execution engine
├── main.js            # Main application logic
├── test.xml           # Sample XML file
├── Tsa17.xml          # Tibetan Buddhist text (sample)
├── tsa.p              # Sample Prolog program
└── README.md          # This file
```

---

## Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome/Edge | Current | ✅ Full Support |
| Firefox | Current | ✅ Full Support |
| Safari | Current | ✅ Full Support |
| Opera | Current | ✅ Full Support |

**Not Supported:** Internet Explorer (requires ES6 features)

---

## Project History

### Original Java Version (1999-2002)

- **Author:** Michael Winikoff (W-Prolog 1.2, 1996)
- **Extended by:** Michael Fischer (XML integration, 1999-2002)
- **Purpose:** Computational linguistics research
- **Use Case:** Analyzing Tibetan Buddhist texts

### JavaScript Port (2025)

- **Complete rewrite** from Java to JavaScript
- **Modern ES6 classes** and modular design
- **Enhanced UI** with responsive design
- **Zero dependencies** - pure vanilla JavaScript
- **100% feature parity** with original

---

## Known Limitations

1. **CORS for XML Files**
   - Local file loading requires a web server due to CORS
   - Use `python -m http.server` or similar for development

2. **Single-threaded Execution**
   - JavaScript is single-threaded (unlike Java)
   - Very long queries may briefly freeze UI
   - Mitigated by setTimeout wrappers

3. **Stack Depth**
   - Limited by browser JavaScript stack
   - Very deep recursion may cause issues

---

## License

This is a derivative work of the original XMLProlog 2004 by Michael Winikoff and Michael Fischer.

MIT License - Feel free to use and modify for your projects.

---

## Credits

### Original Java Version
- **Michael Winikoff** - W-Prolog 1.2 (1996)
- **Michael Fischer** - XML integration and extensions (1999-2002)

### JavaScript Port (2025)
- Complete rewrite maintaining compatibility with original Prolog syntax
- Enhanced with modern web standards and best practices

---

## Contributing

Contributions are welcome! Areas for improvement:
- Bug fixes
- Performance optimizations
- Additional built-in predicates
- UI/UX enhancements
- Documentation improvements

---

<div align="center">

**Made with ❤️ for the Prolog and computational linguistics community**

[⬆ Back to Top](#xmlprolog-2004---javascript-edition)

</div>
