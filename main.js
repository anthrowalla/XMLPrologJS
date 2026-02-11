/**
 * main.js - Main Application Logic
 *
 * Connects the UI to the Prolog engine and handles user interactions
 */

// Global variables
let currentEngine = null;
let currentDatabase = null;
let queryResults = null;

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

/**
 * Initialize the application
 */
function initializeApp() {
    // Get DOM elements
    const queryInput = document.getElementById('query-input');
    const programText = document.getElementById('program-text');
    const resultsText = document.getElementById('results-text');
    const fileInput = document.getElementById('file-input');
    const fileLoadInput = document.getElementById('file-load-input');

    // Set up IO
    queryResults = new PrologIO(resultsText);
    IO.setIO(queryResults);

    // Set up event listeners
    document.getElementById('btn-run').addEventListener('click', handleRunQuery);
    document.getElementById('btn-consult').addEventListener('click', handleConsult);
    document.getElementById('btn-load').addEventListener('click', handleLoad);
    document.getElementById('btn-save').addEventListener('click', handleSave);
    document.getElementById('btn-more').addEventListener('click', handleMore);
    document.getElementById('btn-clear').addEventListener('click', handleClear);

    // Options
    document.getElementById('opt-all-solutions').addEventListener('change', function(e) {
        if (currentEngine) {
            currentEngine.all_results = e.target.checked;
        }
    });

    document.getElementById('opt-occur-check').addEventListener('change', function(e) {
        Term.occurcheck = e.target.checked;
    });

    document.getElementById('opt-trace').addEventListener('change', function(e) {
        if (currentEngine) {
            currentEngine.trace = e.target.checked;
        }
    });

    // File input
    fileLoadInput.addEventListener('change', handleFileSelected);

    // Allow Enter key in query input to run query (with Ctrl/Cmd)
    queryInput.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            handleRunQuery();
        }
    });

    // Update status
    updateStatus('Ready');
    updateMemoryInfo();
}

/**
 * Handle Run Query button click
 */
function handleRunQuery() {
    const queryInput = document.getElementById('query-input');
    const programText = document.getElementById('program-text');
    const resultsText = document.getElementById('results-text');
    const allSolutions = document.getElementById('opt-all-solutions').checked;

    // Clear results
    resultsText.value = '';
    queryResults.clear();

    const queryString = queryInput.value.trim();
    const programString = programText.value;

    if (!queryString) {
        IO.error('handleRunQuery', 'Please enter a query');
        return;
    }

    updateStatus('Running query...', true);

    // Use setTimeout to allow UI to update
    setTimeout(function() {
        try {
            // Parse the query
            let queryStr = queryString.trim();

            // Remove trailing period if present (we'll wrap in list)
            if (queryStr.endsWith('.')) {
                queryStr = queryStr.slice(0, -1);
            }

            // Wrap in list for parsing (without period inside)
            const queryListStr = "[" + queryStr + "]";
            const ps = new ParseString(queryListStr, queryResults);
            const queryTerm = new Term(ps);

            // Create or reuse database
            if (currentDatabase === null) {
                currentDatabase = new Map();
                try {
                    ParseString.consult(programString, currentDatabase, queryResults);
                } catch (e) {
                    IO.error('parseProgram', 'Cannot parse program: ' + e.message);
                    updateStatus('Error');
                    return;
                }
            }

            // Create engine
            currentEngine = new Engine(queryTerm, currentDatabase, queryResults);
            currentEngine.all_results = allSolutions;
            currentEngine.trace = document.getElementById('opt-trace').checked;

            // Run the query
            const result = currentEngine.all_results ?
                currentEngine.runAllSolutions() :
                currentEngine.run(false);

            updateStatus('Done');
        } catch (e) {
            IO.error('handleRunQuery', e.message);
            console.error(e);
            updateStatus('Error');
        }
        updateMemoryInfo();
    }, 10);
}

/**
 * Handle Consult button click (reload program)
 */
function handleConsult() {
    const programText = document.getElementById('program-text');
    const resultsText = document.getElementById('results-text');

    // Clear results
    resultsText.value = '';
    queryResults.clear();

    // Reset database
    currentDatabase = new Map();
    currentEngine = null;

    const programString = programText.value;

    updateStatus('Consulting program...', true);

    setTimeout(function() {
        try {
            ParseString.consult(programString, currentDatabase, queryResults);
            IO.result('Program consulted successfully.');
            updateStatus('Program consulted');
        } catch (e) {
            IO.error('handleConsult', e.message);
            console.error(e);
            updateStatus('Error');
        }
        updateMemoryInfo();
    }, 10);
}

/**
 * Handle Load button click
 */
function handleLoad() {
    const fileLoadInput = document.getElementById('file-load-input');
    fileLoadInput.click();
}

/**
 * Handle file selection
 */
function handleFileSelected(event) {
    const file = event.target.files[0];
    const fileInput = document.getElementById('file-input');
    const programText = document.getElementById('program-text');

    if (file) {
        fileInput.value = file.name;
        updateStatus('Loading file...', true);

        const reader = new FileReader();
        reader.onload = function(e) {
            programText.value = e.target.result;
            // Reset database when loading new file
            currentDatabase = null;
            currentEngine = null;
            updateStatus('File loaded: ' + file.name);
            updateMemoryInfo();
        };
        reader.onerror = function() {
            IO.error('handleFileSelected', 'Error reading file');
            updateStatus('Error loading file');
        };
        reader.readAsText(file);
    }

    // Reset file input so same file can be selected again
    event.target.value = '';
}

/**
 * Handle Save button click
 */
function handleSave() {
    const programText = document.getElementById('program-text');
    const content = programText.value;

    // Create a blob and download link
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prolog-program.pl';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    updateStatus('Program saved');
}

/**
 * Handle More button click (get next solution)
 */
function handleMore() {
    if (currentEngine === null) {
        IO.diagnostic('No engine running. Run a query first.');
        return;
    }

    updateStatus('Finding more solutions...', true);

    setTimeout(function() {
        try {
            const result = currentEngine.more();
            updateStatus('Done');
        } catch (e) {
            IO.error('handleMore', e.message);
            console.error(e);
            updateStatus('Error');
        }
        updateMemoryInfo();
    }, 10);
}

/**
 * Handle Clear button click
 */
function handleClear() {
    const resultsText = document.getElementById('results-text');
    resultsText.value = '';
    queryResults.clear();
    updateStatus('Results cleared');
}

/**
 * Update the status bar
 * @param {string} text - Status text
 * @param {boolean} isLoading - Whether to show loading indicator
 */
function updateStatus(text, isLoading = false) {
    const statusText = document.getElementById('status-text');
    statusText.textContent = text;

    if (isLoading) {
        statusText.classList.add('loading');
    } else {
        statusText.classList.remove('loading');
    }
}

/**
 * Update memory info (approximate)
 */
function updateMemoryInfo() {
    const memoryInfo = document.getElementById('memory-info');
    if (performance.memory) {
        const used = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
        const total = Math.round(performance.memory.totalJSHeapSize / 1024 / 1024);
        memoryInfo.textContent = `Memory: ${used}MB / ${total}MB`;
    } else {
        memoryInfo.textContent = '';
    }
}

/**
 * Load and parse XML file for xmlparse/2
 * @param {string} filename - The filename
 * @returns {Promise<Term>} - The parsed XML term
 */
async function loadXMLFile(filename) {
    try {
        // Try to fetch the file
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error(`Failed to load XML file: ${filename}`);
        }
        const xmlText = await response.text();

        // Cache the XML content for use by xmlparse/2
        if (!window._xmlCache) {
            window._xmlCache = {};
        }
        window._xmlCache[filename] = xmlText;

        return XMLPrologHandler.parseXMLString(xmlText);
    } catch (e) {
        // If fetch fails, try reading from file input
        IO.error('loadXMLFile', e.message);
        return null;
    }
}

/**
 * Load XML file from file input
 * @param {File} file - The file object
 * @returns {Promise<string>} - The XML content
 */
function loadXMLFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const xmlText = e.target.result;

            // Cache the XML content
            if (!window._xmlCache) {
                window._xmlCache = {};
            }
            window._xmlCache[file.name] = xmlText;

            resolve(xmlText);
        };
        reader.onerror = function() {
            reject(new Error('Error reading XML file'));
        };
        reader.readAsText(file);
    });
}

/**
 * Load sample data (for demonstration)
 */
function loadSampleData() {
    const programText = document.getElementById('program-text');

    const sampleProgram = `% Sample Prolog Program - Family Relationships

% Facts
parent(tom, bob).
parent(tom, liz).
parent(bob, pat).
parent(bob, jim).
parent(pat, tim).
parent(liz, ann).
parent(liz, joe).

% Rules
child(X, Y) :- parent(Y, X).
grandparent(X, Y) :- parent(X, Z), parent(Z, Y).
ancestor(X, Y) :- parent(X, Y).
ancestor(X, Y) :- parent(X, Z), ancestor(Z, Y).

% Find all descendants
descendant(X, Y) :- child(X, Y).
descendant(X, Y) :- child(X, Z), descendant(Z, Y).

% Sibling relationship
sibling(X, Y) :- parent(Z, X), parent(Z, Y), X \\= Y.
`;

    programText.value = sampleProgram;
    currentDatabase = null;
    currentEngine = null;

    IO.result('Sample program loaded.');
    updateStatus('Sample data loaded');
}

/**
 * Load sample query
 */
function loadSampleQuery() {
    const queryInput = document.getElementById('query-input');
    queryInput.value = 'child(Who, tom).';
}

/**
 * Export functions for global access
 */
window.XMLPrologApp = {
    runQuery: handleRunQuery,
    consult: handleConsult,
    clear: handleClear,
    loadSample: loadSampleData,
    loadXML: loadXMLFile,
    loadXMLFromFile: loadXMLFromFile,
    getEngine: () => currentEngine,
    getDatabase: () => currentDatabase
};

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+Enter - Run query
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeElement = document.activeElement;
        if (activeElement.id === 'query-input' || activeElement.id === 'program-text') {
            handleRunQuery();
        }
    }

    // Escape - Clear results
    if (e.key === 'Escape') {
        handleClear();
    }

    // F1 - Load sample
    if (e.key === 'F1') {
        e.preventDefault();
        loadSampleData();
    }
});

// Add some helpful info to console
console.log('XMLProlog 2004 - JavaScript Prolog Interpreter');
console.log('Keyboard shortcuts:');
console.log('  Ctrl+Enter - Run query');
console.log('  Escape - Clear results');
console.log('  F1 - Load sample data');
console.log('');
console.log('API available as window.XMLPrologApp');
