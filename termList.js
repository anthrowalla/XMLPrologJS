/**
 * TermList.js - Linked List of Terms
 *
 * Simple list of terms with database resolution capabilities
 */

class TermList {
    /**
     * Create a TermList
     * @param {Term|ParseString} t - The term or ParseString to parse
     * @param {TermList} n - The next term list node
     * @param {TermList} d - A term list to copy definer from
     */
    constructor(t, n = null, d = null) {
        this.definer = null;

        // Check if first argument is a ParseString (using duck typing since ParseString might not be loaded yet)
        if (t && typeof t === 'object' && typeof t.current === 'function' && typeof t.getname === 'function') {
            this._parseFromParseString(t);
        } else {
            this.term = t;
            this.next = n;

            if (d !== null && d.definer !== null) {
                this.definer = d.definer;
            }
        }
    }

    /**
     * Parse a TermList from a ParseString
     * @private
     */
    _parseFromParseString(ps) {
        const ts = [];
        const tsl = [];
        let i = 0;

        ts[i++] = new Term(ps);
        ps.skipspace();

        if (ps.current() === ':') {
            ps.advance();

            if (ps.current() !== '-') {
                ps.parseerror("Expecting '-' after ':'");
            }

            ps.advance();
            ps.skipspace();

            ts[i++] = new Term(ps);
            ps.skipspace();

            while (ps.current() === ',') {
                ps.advance();
                ps.skipspace();
                ts[i++] = new Term(ps);
                ps.skipspace();
            }

            tsl[i] = null;

            for (let j = i - 1; j > 0; j--) {
                tsl[j] = new TermList(ts[j], tsl[j + 1]);
            }

            this.term = ts[0];
            this.next = tsl[1];
        } else {
            this.term = ts[0];
            this.next = null;
        }

        if (ps.current() !== '.') {
            ps.parseerror("Expecting '.'");
        }
        ps.advance();
    }

    /**
     * Get the number of clauses defining this term
     */
    numclauses() {
        if (this.definer === null) return 0;
        return this.definer.size();
    }

    /**
     * Erase the list (for cleanup)
     */
    eraseList() {
        let k = this.next;
        this.next = null;
        if (k !== null) {
            k.eraseList();
        }
    }

    /**
     * Append a term to the end of the list
     */
    append(t) {
        let k;
        for (k = this; k.next !== null; k = k.next) {
            // Iterate to end
        }
        k.next = new TermList(t);
    }

    /**
     * Count the number of items in the list
     */
    countList() {
        let k;
        let c = 1;
        for (k = this; k.next !== null; k = k.next) {
            c++;
        }
        return c;
    }

    /**
     * Get the term
     */
    getTerm() {
        return this.term;
    }

    /**
     * Get the rest of the list
     */
    getRest() {
        return this.next;
    }

    /**
     * String representation
     */
    toString() {
        let s = "[" + this.term.toString();
        let tl = this.next;

        while (tl !== null) {
            s = s + ", " + tl.term.toString();
            tl = tl.next;
        }

        if (this.definer !== null) {
            s = s + " (" + this.numclauses() + " clauses)";
        }

        return s + "]";
    }

    /**
     * XML string representation
     */
    toXMLString() {
        let s = "<termlist>" + this.term.toXMLString();
        let tl = this.next;

        while (tl !== null) {
            s = s + tl.term.toXMLString();
            tl = tl.next;
        }

        if (this.definer !== null) {
            s = s + "<numclauses>" + this.numclauses() + "</numclauses>";
        }

        return s + "</termlist>";
    }

    /**
     * Looks up which clauses define atoms once and for all
     * @param {Map} db - The database
     */
    resolve(db) {
        let t;
        const key = this.term.getfunctor() + "/" + this.term.getarity();

        if ((t = db.get(key)) !== null && t !== undefined) {
            if (t.definer !== this.definer) {
                this.definer = t.definer;
            }
        } else {
            if (this.definer === null) {
                this.definer = new TermListVector(1, 1);
            }
            db.set(key, this);
        }

        if (this.next !== null) {
            this.next.resolve(db);
        }
    }

    /**
     * Check equality (for debugging/retract)
     */
    equals(a) {
        return this.toString() === a.toString();
    }

    /**
     * Convert to XML list format
     */
    xmlList() {
        const tFunctor = this.getTerm();
        const nl = this.getRest();

        if (nl !== null) {
            tFunctor.setarity(1);
            tFunctor.setarg(0, nl.xmlCons());
            this.eraseList();
        }
        return tFunctor;
    }

    /**
     * Convert to cons format
     */
    xmlCons() {
        const t = new Term(Term.cons, 2);
        t.setarg(0, this.getTerm());

        if (this.getRest() !== null) {
            t.setarg(1, this.getRest().xmlCons());
        } else {
            t.setarg(1, Term.nullTerm || new Term(Term.xnull, 0));
        }
        return t;
    }
}

/**
 * TermListVector - Vector-like structure for storing TermLists
 */
class TermListVector {
    constructor(initialCapacity = 10, capacityIncrement = 1) {
        this.elements = [];
        this.last = -1;
        this.capacityIncrement = capacityIncrement;
    }

    /**
     * Add a TermList to the vector
     */
    addElement(t) {
        this.elements.push(t);
        this.last = this.size() - 1;
    }

    /**
     * Add a TermList (alias for addElement)
     */
    addTermList(t) {
        this.addElement(t);
        this.last = this.size() - 1;
    }

    /**
     * Get element at index
     */
    elementAt(i) {
        return this.elements[i];
    }

    /**
     * Get TermList at index
     */
    termListAt(i) {
        this.last = i;
        return this.elements[i];
    }

    /**
     * Remove all elements
     */
    removeAllElements() {
        this.elements = [];
        this.last = -1;
    }

    /**
     * Remove element at index
     */
    removeElementAt(i) {
        this.elements.splice(i, 1);
        this.last = this.size() - 1;
    }

    /**
     * Get the size of the vector
     */
    size() {
        return this.elements.length;
    }

    /**
     * Get the current TermList (last accessed)
     */
    getCurrent() {
        return this.termListAt(this.last);
    }

    /**
     * Get the next TermList
     */
    getNext() {
        if (this.last < this.size() - 1) {
            this.last++;
            return this.termListAt(this.last);
        }
        return null;
    }

    /**
     * Get the previous TermList
     */
    getPrev() {
        if (this.last > 0) {
            this.last--;
            return this.termListAt(this.last);
        }
        return null;
    }

    /**
     * Find index of a TermList
     */
    indexOf(q) {
        for (let i = 0; i < this.size(); i++) {
            if (q.equals(this.termListAt(i))) return i;
        }
        return -1;
    }
}

// Static flag for equals comparison
TermList.flag = false;
