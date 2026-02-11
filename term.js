/**
 * Term.js - Prolog Term Representation
 *
 * A Term is the basic data structure in Prolog.
 * There are three types of terms:
 * 1. Values (have a functor and arguments)
 * 2. Variables (unbound)
 * 3. References (bound to another variable)
 */

class Term {
    // Static constants
    static cons = "cons";
    static xnull = "null";
    static nullTerm = null;

    // Static configuration
    static occurcheck = false;
    static prettyprint = true;
    static internalparse = false;
    static varnum = 1;

    /**
     * Create a fresh variable
     */
    constructor() {
        if (arguments.length === 0) {
            // Create unbound variable
            this.bound = false;
            this.deref = false;
            this.varid = Term.varnum++;
            this.functor = null;
            this.arity = 0;
            this.args = null;
            this.ref = null;
            this.isNumber = false;
            this.value = null;
            this.isXML = false;
        } else if (arguments.length === 1) {
            const arg1 = arguments[0];
            if (typeof arg1 === 'number') {
                // Create variable with specified varid
                this.bound = false;
                this.deref = false;
                this.varid = arg1;
                this.functor = null;
                this.arity = 0;
                this.args = null;
                this.ref = null;
                this.isNumber = false;
                this.value = null;
                this.isXML = false;
            } else if (typeof arg1 === 'number' && !isNaN(arg1)) {
                // Create number term
                this.functor = arg1.toString();
                this.arity = 0;
                this.bound = true;
                this.deref = false;
                this.isNumber = true;
                this.value = arg1;
            } else if (typeof arg1 === 'string') {
                // Create atom/functor term
                this.functor = arg1;
                this.arity = 0;
                this.bound = true;
                this.deref = false;
                this.args = null;
                this.isNumber = false;
                this.value = null;
                this.isXML = false;
            } else if (arg1 && typeof arg1 === 'object' && typeof arg1.current === 'function' && typeof arg1.getname === 'function') {
                // Duck typing check for ParseString (since it might not be loaded yet)
                // Parse from ParseString
                this._parseFromParseString(arg1);
            } else {
                // Unknown argument type - create as atom with string conversion
                this.functor = String(arg1);
                this.arity = 0;
                this.bound = true;
                this.deref = false;
                this.args = null;
                this.isNumber = false;
                this.value = null;
                this.isXML = false;
            }
        } else if (arguments.length === 2) {
            const [s, a] = arguments;
            // Create term with functor and arity
            this.functor = s;
            this.arity = a;
            this.bound = true;
            this.deref = false;
            this.isNumber = false;
            this.value = null;
            this.isXML = false;
            if (a !== 0) {
                this.args = new Array(a);
            } else {
                this.args = null;
            }
            this.ref = null;
        }
    }

    /**
     * Parse term from ParseString
     * @private
     */
    _parseFromParseString(ps) {
        const ts = [];
        let i = 0;
        let t;

        ps.skipspace();

        const ch = ps.current();

        if ((ch >= 'a' && ch <= 'z') ||
            (Term.internalparse && ch === '_')) {
            // Functor
            this.functor = ps.getname();
            this.bound = true;
            this.deref = false;

            if (ps.current() === '(') {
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

                if (ps.current() !== ')') {
                    ps.parseerror("Expecting: ')'");
                }
                ps.advance();

                this.args = new Array(i);
                for (let j = 0; j < i; j++) {
                    this.args[j] = ts[j];
                }
                this.arity = i;
            } else {
                this.arity = 0;
                this.args = null;
            }
            this.isNumber = false;
            this.value = null;
            this.isXML = false;
            this.ref = null;
        } else if (ch === '"' || ch === '\'') {
            // Quoted string
            this.functor = ps.getquoted();
            this.arity = 0;
            this.bound = true;
            this.deref = false;
            this.args = null;
            this.isNumber = false;
            this.value = null;
            this.isXML = false;
            this.ref = null;
        } else if (ch >= 'A' && ch <= 'Z') {
            // Variable
            this.bound = true;
            this.deref = true;
            this.ref = ps.getvar();
            this.functor = null;
            this.arity = 0;
            this.args = null;
            this.isNumber = false;
            this.value = null;
            this.isXML = false;
        } else if ((ch >= '0' && ch <= '9') || ch === '-' || ch === '+') {
            // Number
            this.functor = ps.getnum();
            this.arity = 0;
            this.bound = true;
            this.deref = false;
            this.isNumber = true;
            this.value = parseFloat(this.functor);
            this.args = null;
            this.isXML = false;
            this.ref = null;
        } else if (ch === '[') {
            // List
            ps.advance();

            if (ps.current() === ']') {
                ps.advance();
                this.functor = Term.xnull;
                this.arity = 0;
                this.bound = true;
                this.deref = false;
                this.args = null;
                this.isNumber = false;
                this.value = null;
                this.isXML = false;
                this.ref = null;
            } else {
                ps.skipspace();
                ts[i++] = new Term(ps);
                ps.skipspace();

                while (ps.current() === ',') {
                    ps.advance();
                    ps.skipspace();
                    ts[i++] = new Term(ps);
                    ps.skipspace();
                }

                if (ps.current() === '|') {
                    ps.advance();
                    ps.skipspace();
                    ts[i++] = new Term(ps);
                    ps.skipspace();
                } else {
                    ts[i++] = Term.nullTerm || new Term(Term.xnull, 0);
                }

                if (ps.current() !== ']') {
                    ps.parseerror("Expecting ']'");
                }
                ps.advance();

                this.bound = true;
                this.deref = false;
                this.functor = Term.cons;
                this.arity = 2;
                this.args = new Array(2);
                this.isNumber = false;
                this.value = null;
                this.isXML = false;
                this.ref = null;

                // Build cons chain
                for (let j = i - 2; j > 0; j--) {
                    t = new Term(Term.cons, 2);
                    t.setarg(0, ts[j]);
                    t.setarg(1, ts[j + 1]);
                    ts[j] = t;
                }

                this.args[0] = ts[0];
                this.args[1] = ts[1];
            }
        } else {
            ps.parseerror("Term should begin with a letter, a digit or '['");
        }
    }

    /**
     * Binds a variable to a term
     */
    bind(t) {
        if (!this.bound) {
            this.bound = true;
            this.deref = true;
            this.ref = t;
        } else {
            IO.error("Term.bind(" + this + ")", "Can't bind nonvar!");
        }
    }

    /**
     * Unbinds a term - resets it to a variable
     */
    unbind() {
        if (this.bound) {
            this.bound = false;
        } else {
            IO.error("Term.unbind", "Can't unbind var!");
        }
    }

    /**
     * Sets an argument at a specific position
     */
    setarg(pos, val) {
        if (this.bound && !this.deref) {
            this.args[pos] = val;
        } else {
            IO.error("Term.setarg(" + pos + "," + val + ")", "Can't setarg on variables!");
        }
    }

    /**
     * Gets an argument at a specific position
     */
    getarg(pos) {
        if (this.bound) {
            if (this.deref) {
                return this.ref.getarg(pos);
            } else {
                return this.args[pos];
            }
        } else {
            IO.fatalerror("Term.getarg", "Error - lookup on unbound term!");
            return null;
        }
    }

    /**
     * Checks if term is bound
     */
    isBound() {
        return this.bound;
    }

    /**
     * Checks if term is a number
     */
    isDouble() {
        if (this.bound) {
            if (this.deref) {
                return this.ref.isDouble();
            } else {
                return this.isNumber;
            }
        } else {
            return false;
        }
    }

    /**
     * Gets the double value
     */
    getDouble() {
        if (this.bound) {
            if (this.deref) {
                return this.ref.getDouble();
            }
            return this.value;
        } else {
            IO.fatalerror("Term.getDouble", "Error - lookup on unbound term!");
            return null;
        }
    }

    /**
     * Gets the float value
     */
    getFloat() {
        return this.getDouble();
    }

    /**
     * Gets the functor
     */
    getfunctor() {
        if (this.bound) {
            if (this.deref) {
                return this.ref.getfunctor();
            } else {
                return this.functor;
            }
        } else {
            return "";
        }
    }

    /**
     * Sets the functor
     */
    setFunctor(f) {
        this.functor = f;
    }

    /**
     * Gets the arity
     */
    getarity() {
        if (this.bound) {
            if (this.deref) {
                return this.ref.getarity();
            } else {
                return this.arity;
            }
        } else {
            return 0;
        }
    }

    /**
     * Sets the arity
     */
    setarity(x) {
        this.arity = x;
        if (x !== 0) {
            this.args = new Array(x);
        } else {
            this.args = null;
        }
    }

    /**
     * Checks whether a variable occurs in the term
     */
    occurs(varid) {
        if (this.bound) {
            if (this.deref) {
                return this.ref.occurs(varid);
            } else {
                for (let i = 0; i < this.arity; i++) {
                    if (this.args[i].occurs(varid)) return true;
                }
                return false;
            }
        } else {
            return this.varid === varid;
        }
    }

    /**
     * Unification - the basic primitive operation in logic programming
     * @param {Term} t - The term to unify with
     * @param {Array} s - The stack for storing variable bindings
     * @returns {boolean} - True if unification succeeds
     */
    unify(t, s) {
        if (this.bound && this.deref) {
            return this.ref.unify(t, s);
        }
        if (t.bound && t.deref) {
            return this.unify(t.ref, s);
        }
        if (this.bound && t.bound) {
            // Both bound and not deref
            if (this.functor === t.getfunctor() && this.arity === t.getarity()) {
                for (let i = 0; i < this.arity; i++) {
                    if (!this.args[i].unify(t.getarg(i), s)) {
                        return false;
                    }
                }
                return true;
            } else {
                return false;
            }
        }

        // At least one arg not bound
        if (this.bound) {
            t.bind(this);
            s.push(t);
            return true;
        }

        // Do occurcheck if turned on
        if (Term.occurcheck) {
            if (t.occurs(this.varid)) return false;
        }

        this.bind(t);
        s.push(this);
        return true;
    }

    /**
     * Refresh creates new variables
     * @param {Array} l - Array of existing variables
     * @returns {Term} - Refreshed term
     */
    refresh(l) {
        let t;
        if (this.bound) {
            if (this.deref) {
                return this.ref.refresh(l);
            } else {
                t = new Term(this.functor, this.arity);
                for (let i = 0; i < this.arity; i++) {
                    t.args[i] = this.args[i].refresh(l);
                }
                return t;
            }
        } else {
            // Unbound - get or create variable
            return this._getvar(l, this.varid);
        }
    }

    /**
     * Get or create variable from variable list
     * @private
     */
    _getvar(l, v) {
        if (l[v] === null || l[v] === undefined) {
            l[v] = new Term();
        }
        return l[v];
    }

    /**
     * Displays a term in standard notation
     */
    toString() {
        let s;
        if (this.bound) {
            if (this.deref) {
                return this.ref.toString();
            } else {
                // Empty list
                if (this.functor === Term.xnull && this.arity === 0 && Term.prettyprint) {
                    return "[]";
                }

                // List notation
                if (this.functor === Term.cons && this.arity === 2 && Term.prettyprint) {
                    let t;
                    s = "[" + this.args[0];
                    t = this.args[1];

                    while (t.getfunctor() === Term.cons && t.getarity() === 2) {
                        s = s + "," + t.getarg(0);
                        t = t.getarg(1);
                    }

                    if (t.getfunctor() === Term.xnull && t.getarity() === 0) {
                        s = s + "]";
                    } else {
                        s = s + "|" + t + "]";
                    }
                    return s;
                } else {
                    // Regular term
                    s = this.functor;
                    if (this.arity > 0) {
                        s = s + "(";
                        for (let i = 0; i < this.arity - 1; i++) {
                            s = s + this.args[i].toString() + ",";
                        }
                        s = s + this.args[this.arity - 1].toString() + ")";
                    }
                }
                return s;
            }
        } else {
            return ("_" + this.varid);
        }
    }

    /**
     * Displays a term as simple string (for text content)
     */
    toSString() {
        let s;
        if (this.bound) {
            if (this.deref) {
                return this.ref.toSString();
            } else {
                if (this.functor === Term.xnull && this.arity === 0) {
                    return "";
                }
                if (this.functor === Term.cons && this.arity === 2) {
                    let t;
                    s = "" + this.args[0].toSString();
                    t = this.args[1];

                    while (t.getfunctor() === Term.cons && t.getarity() === 2) {
                        s = s + t.getarg(0).toSString();
                        t = t.getarg(1);
                    }
                    return s;
                } else {
                    s = this.functor;
                    if (this.arity > 0) {
                        s = s + "(";
                        for (let i = 0; i < this.arity - 1; i++) {
                            s = s + this.args[i].toString() + ",";
                        }
                        s = s + this.args[this.arity - 1].toString() + ")";
                    }
                }
                return s;
            }
        } else {
            return ("_" + this.varid);
        }
    }

    /**
     * Displays a term in XML notation
     */
    toXMLString() {
        let s;
        if (this.bound) {
            if (this.deref) {
                // Check if functor starts with uppercase
                if (this.ref.functor && this.ref.functor.charAt(0) >= 'A' && this.ref.functor.charAt(0) <= 'Z') {
                    return "<" + this.ref.functor + ">" + this.ref.toXMLString() + "</" + this.ref.functor + ">";
                } else {
                    return this.ref.toXMLString();
                }
            } else {
                if (this.functor === Term.xnull && this.arity === 0 && Term.prettyprint) {
                    return "";
                }
                if (this.functor === Term.cons && this.arity === 2 && Term.prettyprint) {
                    s = "<list>" + this.args[0] + this.args[1].toXMLString() + "</list>";
                    return s;
                } else {
                    if (this.arity > 0) {
                        s = "<" + this.functor + ">";
                        for (let i = 0; i < this.arity - 1; i++) {
                            s = s + this.args[i].toXMLString();
                        }
                        s = s + this.args[this.arity - 1].toXMLString() + "</" + this.functor + ">";
                    } else {
                        s = this.functor;
                    }
                }
                return s;
            }
        } else {
            return ("<unbound name=\"_" + this.varid + "\"/>");
        }
    }

    /**
     * Creates a cons cell with this term as the head
     */
    newCons() {
        const x = new Term(Term.cons, 2);
        x.setarg(0, this);
        x.setarg(1, Term.nullTerm || new Term(Term.xnull, 0));
        return x;
    }

    /**
     * Adds a term to a cons list
     */
    addCons(q) {
        if (this.getfunctor() !== Term.cons) return null; // not a cons cell

        if (this.getarg(1) === Term.nullTerm || (this.getarg(1).getfunctor() === Term.xnull)) {
            this.setarg(1, q.newCons());
            return this;
        }

        let p;
        for (p = this; p.getarg(1).getfunctor() === Term.cons; p = p.getarg(1));

        const x = new Term(Term.cons, 2);
        x.setarg(0, q);
        x.setarg(1, Term.nullTerm || new Term(Term.xnull, 0));
        p.setarg(1, x);
        return x;
    }
}

// Initialize nullTerm as a static property
Term.nullTerm = new Term(Term.xnull, 0);
Term.varnum = 1;
