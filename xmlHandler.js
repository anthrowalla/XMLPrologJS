/**
 * XMLHandler.js - XML to Prolog Term Converter
 *
 * Converts XML documents into Prolog terms using DOMParser
 */

class XMLPrologHandler {
    constructor() {
        this.termListStack = [];
        this.termStack = [];
        this.attributes = false;
        this.rootTerm = null;
        this.attributeLabel = "attributes";
    }

    /**
     * Handle the start of the document
     */
    startDocument() {
        // Initialize
    }

    /**
     * Handle the end of the document
     */
    endDocument() {
        // Done
    }

    /**
     * Handle an attribute assignment
     */
    attribute(aname, value, isSpecified) {
        let q;
        if (!this.attributes) {
            this.termListStack.push(new TermList(new Term(this.attributeLabel, 0)));
        }
        const currentList = this.termListStack[this.termListStack.length - 1];
        q = new Term(aname, 1);
        q.setarg(0, new Term(value, 0));
        currentList.append(q);
        this.attributes = true;
    }

    /**
     * Handle the start of an element
     */
    startElement(elname, attrs) {
        let a = null;
        const t = new Term(elname, 0);

        // Handle attributes if present
        if (attrs && attrs.length > 0) {
            const attrList = new TermList(new Term(this.attributeLabel, 0));
            for (let i = 0; i < attrs.length; i++) {
                const q = new Term(attrs[i].name, 1);
                q.setarg(0, new Term(attrs[i].value, 0));
                attrList.append(q);
            }
            a = attrList.xmlList();
        }

        this.termListStack.push(new TermList(new Term(elname, 0)));
        if (a !== null) {
            const currentList = this.termListStack[this.termListStack.length - 1];
            currentList.append(a);
        }
        this.attributes = false;
    }

    /**
     * Handle the end of an element
     */
    endElement(elname) {
        const a = this.termListStack.pop().xmlList();

        if (this.termListStack.length > 0) {
            const currentList = this.termListStack[this.termListStack.length - 1];
            currentList.append(a);
        } else {
            this.rootTerm = a;
        }
    }

    /**
     * Handle character data (text content)
     */
    charData(ch) {
        const t = new Term("text", 1);
        t.setarg(0, new Term(ch, 0));
        const currentList = this.termListStack[this.termListStack.length - 1];
        if (currentList) {
            currentList.append(t);
        }
    }

    /**
     * Get the root term after parsing
     */
    getRootTerm() {
        return this.rootTerm;
    }

    /**
     * Parse an XML string and convert to Prolog term
     * @param {string} xmlString - The XML string to parse
     * @returns {Term} - The root Prolog term
     */
    static parseXMLString(xmlString) {
        const handler = new XMLPrologHandler();
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, "text/xml");

        // Check for parsing errors
        const parseError = doc.querySelector("parsererror");
        if (parseError) {
            throw new Error("XML parsing error: " + parseError.textContent);
        }

        // Traverse the XML document
        handler._traverseNode(doc.documentElement);

        return handler.getRootTerm();
    }

    /**
     * Recursively traverse XML DOM nodes
     * @private
     */
    _traverseNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
            // Start element
            const attrs = [];
            if (node.attributes) {
                for (let i = 0; i < node.attributes.length; i++) {
                    attrs.push({
                        name: node.attributes[i].name,
                        value: node.attributes[i].value
                    });
                }
            }
            this.startElement(node.tagName, attrs);

            // Process children
            for (let i = 0; i < node.childNodes.length; i++) {
                this._traverseNode(node.childNodes[i]);
            }

            // End element
            this.endElement(node.tagName);
        } else if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent.trim();
            if (text.length > 0) {
                this.charData(text);
            }
        }
        // Ignore other node types (comments, processing instructions, etc.)
    }

    /**
     * Parse an XML file and convert to Prolog term
     * @param {string} xmlContent - The XML file content
     * @returns {Term} - The root Prolog term
     */
    static parseXMLFile(xmlContent) {
        return XMLPrologHandler.parseXMLString(xmlContent);
    }
}

/**
 * Alternative XML handler that builds terms differently
 * This is a simpler implementation that mirrors the original Java handler
 */
class XMLPrologHandler3 {
    constructor(engine) {
        this.engine = engine;
        this.termListStack = [];
        this.termStack = [];
        this.attributes = false;
        this.rootTerm = null;
    }

    /**
     * Parse an XML string and convert to Prolog term
     * @param {string} xmlString - The XML string to parse
     * @returns {Term} - The root Prolog term
     */
    static parseXMLString(xmlString, engine = null) {
        const handler = new XMLPrologHandler3(engine);
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, "text/xml");

        // Check for parsing errors
        const parseError = doc.querySelector("parsererror");
        if (parseError) {
            throw new Error("XML parsing error: " + parseError.textContent);
        }

        // Traverse the XML document
        handler._traverseNode(doc.documentElement);

        return handler.getRootTerm();
    }

    /**
     * Recursively traverse XML DOM nodes
     * @private
     */
    _traverseNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
            // Start element with attributes
            this._startElement(node);

            // Process children
            for (let i = 0; i < node.childNodes.length; i++) {
                this._traverseNode(node.childNodes[i]);
            }

            // End element
            this._endElement(node.tagName);
        } else if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            if (text && text.trim().length > 0) {
                this._charData(text);
            }
        }
    }

    /**
     * Start element processing
     * @private
     */
    _startElement(node) {
        let a = null;

        // Process attributes
        if (node.attributes && node.attributes.length > 0) {
            const attrTerm = new Term("attributes", 0);
            const attrList = new TermList(attrTerm);

            for (let i = 0; i < node.attributes.length; i++) {
                const attr = node.attributes[i];
                const attrTerm = new Term(attr.name, 1);
                attrTerm.setarg(0, new Term(attr.value, 0));
                attrList.append(attrTerm);
            }
            a = attrList.xmlList();
        }

        // Start new element
        const elementTerm = new Term(node.tagName, 0);
        const elementList = new TermList(elementTerm);

        if (a !== null) {
            elementList.append(a);
        }

        this.termListStack.push(elementList);
        this.attributes = false;
    }

    /**
     * End element processing
     * @private
     */
    _endElement(elname) {
        const a = this.termListStack.pop().xmlList();

        if (this.termListStack.length > 0) {
            const parentList = this.termListStack[this.termListStack.length - 1];
            parentList.append(a);
        } else {
            this.rootTerm = a;
        }
    }

    /**
     * Character data processing
     * @private
     */
    _charData(ch) {
        const t = new Term("text", 1);
        t.setarg(0, new Term(ch.trim(), 0));
        const currentList = this.termListStack[this.termListStack.length - 1];
        if (currentList) {
            currentList.append(t);
        }
    }

    /**
     * Get the root term after parsing
     */
    getRootTerm() {
        return this.rootTerm;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { XMLPrologHandler, XMLPrologHandler3 };
}
