/**
 * ParseString.js - Prolog Parser
 *
 * Parsing library for Prolog syntax
 */

class ParseString {
    /**
     * Initialize parser with a string
     * @param {string} s - The string to parse
     * @param {Object} source - The source component for error highlighting (optional)
     */
    constructor(s, source = null) {
        this.str = s;
        this.posn = 0;
        this.start = 0;
        this.varnum = 0;
        this.source = source || IO.getIO();
        this.vardict = new Map(); // Using Map for variable storage
    }

    /**
     * Get the current character
     */
    current() {
        if (this.empty()) {
            return '#'; // Can't be space
        }
        return this.str.charAt(this.posn);
    }

    /**
     * Check if the parsestring is empty
     */
    empty() {
        return this.posn >= this.str.length;
    }

    /**
     * Move a character forward
     */
    advance() {
        this.posn++;
        if (this.posn >= this.str.length) {
            this.posn = this.str.length;
        }
    }

    /**
     * Recognise a name (sequence of alphanumerics and underscore)
     */
    getname() {
        this.start = this.posn;
        this.posn++;

        let ch;
        while (!this.empty()) {
            ch = this.current();
            if ((ch >= '0' && ch <= '9') ||
                (ch >= 'a' && ch <= 'z') ||
                (ch >= 'A' && ch <= 'Z') ||
                ch === '_') {
                this.posn++;
            } else {
                break;
            }
        }

        const s = this.str.substring(this.start, this.posn);
        return s;
    }

    /**
     * Recognise a number
     */
    getnum() {
        let s;
        let fullstop = false;

        this.start = this.posn;
        this.posn++;

        // Handle sign
        while (!this.empty() && (this.current() === '-' || this.current() === '+')) {
            this.posn++;
        }

        // Handle digits and decimal point
        while (!this.empty()) {
            const ch = this.current();
            if ((ch >= '0' && ch <= '9') || (!fullstop && ch === '.')) {
                if (ch === '.') {
                    fullstop = true;
                }
                this.posn++;
            } else {
                break;
            }
        }

        s = this.str.substring(this.start, this.posn);
        if (!fullstop) {
            s = s + ".0";
        }
        return s;
    }

    /**
     * Recognise a quoted entity
     */
    getquoted() {
        let s;
        this.start = this.posn;

        if (this.current() === '\'') {
            this.start = ++this.posn;
            while (!this.empty() && this.current() !== '\'') {
                this.posn++;
            }
        } else if (this.current() === '"') {
            this.start = ++this.posn;
            while (!this.empty() && this.current() !== '"') {
                this.posn++;
            }
        }

        if (this.start === this.posn) {
            s = "";
        } else {
            s = this.str.substring(this.start, this.posn);
        }
        if (!this.empty()) {
            this.posn++; // Advance past quote end
        }

        return s;
    }

    /**
     * Get the Term corresponding to a name.
     * If the name is new, create a new variable
     */
    getvar() {
        const s = this.getname();
        let t = this.vardict.get(s);

        if (t === null || t === undefined) {
            t = new Term(this.varnum++);
            t.setFunctor(s);
            this.vardict.set(s, t);
        }

        return t;
    }

    /**
     * Get the variable name for a term
     */
    getVarname() {
        return this.vardict.get(this);
    }

    /**
     * Handle errors in one place
     */
    parseerror(s) {
        IO.diagnostic("Unexpected character: " + s);
        if (this.source && this.source.select) {
            this.source.select(this.posn, this.posn + 1);
        }
        throw new Error(s);
    }

    /**
     * Skip spaces and Prolog comments
     */
    skipspace() {
        while (!this.empty()) {
            // Skip whitespace
            while (!this.empty() && this._isSpace(this.current())) {
                this.advance();
            }

            if (this.empty()) break;

            // Check for comments
            const ch = this.current();
            if (ch === '%') {
                // Single-line comment
                this.advance();
                while (!this.empty() && this.current() !== '\n') {
                    this.advance();
                }
                // Advance past the newline
                if (!this.empty() && this.current() === '\n') {
                    this.advance();
                }
                // Continue loop to skip more whitespace/comments
            } else if (ch === '/') {
                this.advance();
                if (this.empty()) break;
                if (this.current() === '*') {
                    // Multi-line comment /* ... */
                    this.advance();
                    while (!this.empty() && this.current() !== '*') {
                        this.advance();
                    }
                    if (!this.empty()) {
                        this.advance(); // Move past '*'
                        if (!this.empty() && this.current() === '/') {
                            this.advance(); // Move past '/'
                        }
                    }
                    // Continue loop to skip more whitespace/comments
                } else {
                    // Not a comment, just a slash - we've already advanced, so stop
                    break;
                }
            } else {
                // Not whitespace and not a comment - stop
                break;
            }
        }
    }

    /**
     * Check if character is whitespace
     * @private
     */
    _isSpace(ch) {
        return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
    }

    /**
     * This resets the variable dictionary for the next clause
     */
    nextclause() {
        this.vardict = new Map();
        this.varnum = 0;
    }

    /**
     * Static method to consult (parse) a Prolog program string
     * @param {string} s - The Prolog program string
     * @param {Map} db - The database to extend with clauses
     * @param {Object} tc - Optional IO reference for error selection
     * @returns {Map} - The augmented database
     */
    static consult(s, db, tc = null) {
        const ps = new ParseString(s, tc);
        let tls;

        ps.skipspace();
        while (!ps.empty()) {
            tls = new TermList(ps);
            ParseString.passert(tls, db);
            ps.skipspace();
            ps.nextclause(); // New set of vars
        }
        return db;
    }

    /**
     * Static method to resolve all references in the database
     * @param {Map} db - The database
     */
    static resolve(db) {
        // Resolution is now handled incrementally in assert
        // This method is kept for compatibility
    }

    /**
     * Static method to assert a clause into the database
     * @param {TermList} tls - The term list to assert
     * @param {Map} db - The database
     * @returns {Map} - The database
     */
    static passert(tls, db) {
        const func = tls.term.getfunctor();
        const arity = tls.term.getarity();
        let t;

        const key = func + "/" + arity;

        if ((t = db.get(key)) !== null && t !== undefined) {
            // Already in db
            if (t.definer.size() === 0) {
                db.set(key, tls);
            }
            t.definer.addTermList(tls);
            tls.definer = t.definer;
        } else {
            tls.definer = new TermListVector(1, 1);
            tls.definer.addTermList(tls);
            db.set(key, tls);
        }
        return db;
    }

    /**
     * String representation for debugging
     */
    toString() {
        const before = this.str.substring(0, this.posn);
        const after = this.str.substring(this.posn);
        return "{" + before + " ^ " + after + " | vardict }";
    }
}

/**
 * ChoicePoint class for backtracking
 */
class ChoicePoint {
    constructor(clausenum, goal) {
        this.clausenum = clausenum;
        this.goal = goal;
    }
}

/**
 * OnceMark class for once/1 predicate
 */
class OnceMark {
    constructor() {
        // Marker for once/1
    }
}
