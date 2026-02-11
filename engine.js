/**
 * Engine.js - Prolog Execution Engine
 *
 * Executes Prolog queries with unification, backtracking, and built-in predicates
 */

class Engine {
    /**
     * Create an Engine
     * @param {Term} g - The goal term
     * @param {Map} prog - The initial program database
     * @param {PrologIO} ioo - Optional IO channel
     */
    constructor(g, prog, ioo = null) {
        this.stack = [];
        this.db = prog;
        this.goal = new TermList(g, null);
        this.call = g;
        this.trace = false;
        this.all_results = true;
        this.buffer = "";
        this.done = false;
        this.failgoal = null;

        // Set up IO
        if (ioo === null) {
            this.consoleIO = IO.getIO();
        } else {
            this.consoleIO = ioo;
        }
        this.printIO = this.consoleIO;

        // Enable underscore as first character of term
        Term.internalparse = true;

        // Add built-in predicates (only if not already added)
        if (!prog.has('_builtinsLoaded')) {
            try {
                this._addBuiltins(prog);
                prog.set('_builtinsLoaded', true);
            } catch (e) {
                IO.fatalerror("Engine.init", "Can't parse default program! " + e.message);
            }
        }

        Term.internalparse = false;
        this.goal.resolve(this.db);

        // Create fail goal
        this.failgoal = new TermList(new Term("fail", 0), null);
        this.failgoal.resolve(this.db);

        this.time = Date.now();
    }

    /**
     * Add built-in predicates to the database
     * @private
     */
    _addBuiltins(prog) {
        const builtins =
            "pac. eq(X,X). fail :- eq(c,d). print(X) :- _print(X)." +
            "write(X) :- _print(X)." +
            "if(X,Y,Z) :- once(wprologtest(X,R)) , wprologcase(R,Y,Z)." +
            "wprologtest(X,yes) :- call(X). wprologtest(X,no). " +
            "wprologcase(yes,X,Y) :- call(X). " +
            "wprologcase(no,X,Y) :- call(Y)." +
            "not(X) :- if(X,fail,true). or(X,Y) :- call(X). " +
            "neq(X,Y) :- not(eq(X,Y)). or(X,Y) :- call(Y). " +
            "true. call(X) :- _call(X). " +
            "nl :- _nl. once(X) :- _onceenter , call(X) , _onceleave. " +
            "concat(X,Y) :- _concat(X,Y)." +
            "xmlparse(X,Y) :- _xmlparse(X,Y)." +
            "assert(X) :-  _assert(X). " +
            "retract(X,N) :- _retract(X,N). " +
            "retract(X) :- _call(X), _retract(X). " +
            "retractall(X) :- _call(X), _retract(X), fail. " +
            "retractall(X). " +
            "cut :- _cut. " +
            "add(X,Y,Z) :- _math(add,X,Y,Z). " +
            "subtract(X,Y,Z) :- _math(subtract,X,Y,Z). " +
            "multiply(X,Y,Z) :- _math(multiply,X,Y,Z). " +
            "divide(X,Y,Z) :- _math(divide,X,Y,Z). " +
            "power(X,Y,Z) :- _math(power,X,Y,Z). " +
            "cons(X,Y) :- _call(X), _call(Y). null.";

        ParseString.consult(builtins, prog, null);
    }

    /**
     * Set the goal
     * @param {TermList} g - The new goal
     */
    setGoal(g) {
        this.goal = g;
        this.call = g.term;
        this.goal.resolve(this.db);
        this.time = Date.now();
    }

    /**
     * Set the goal from a Term
     * @param {Term} g - The new goal term
     */
    setGoalFromTerm(g) {
        this.setGoal(new TermList(g, null));
    }

    /**
     * Set the console IO
     * @param {PrologIO} p - The PrologIO object
     */
    setConsole(p) {
        if (p !== null) {
            this.consoleIO = p;
        }
    }

    /**
     * Set the print IO
     * @param {PrologIO} p - The PrologIO object
     */
    setPrint(p) {
        if (p !== null) {
            this.printIO = p;
        }
    }

    /**
     * Dump trace information
     * @param {number} clausenum - The clause number
     */
    dump(clausenum) {
        if (this.trace) {
            IO.trace("Goal: " + this.goal + " clausenum = " + clausenum);
        }
    }

    /**
     * Check if execution is done
     */
    isDone() {
        return this.done;
    }

    /**
     * Set the done flag
     */
    setDone() {
        this.done = true;
    }

    /**
     * Set the done flag
     * @param {boolean} t - The value to set
     */
    setDoneValue(t) {
        this.done = t;
    }

    /**
     * Run the query - main execution loop
     * @param {boolean} embed - Whether this is an embedded call
     * @returns {string} - The result string
     */
    run(embed = false) {
        let found;
        let func;
        let arity, clausenum;
        let clause, nextclause, ts1, ts2;
        let t;
        let o;
        let cp;
        let vars;

        clausenum = 1;

        while (true) {
            // Success - goal is null
            if (this.goal === null) {
                this.done = false;
                if (embed) {
                    return this.call.toString();
                } else {
                    return "Yes: " + this.call;
                }
            }

            // Error check
            if (this.goal.term === null) {
                this.done = true;
                IO.fatalerror("Engine.run", "goal.term is null!");
            }

            func = this.goal.term.getfunctor();
            arity = this.goal.term.getarity();
            this.dump(clausenum);

            // Main engine loop for user predicates
            if (func.charAt(0) !== '_') {
                // Check if there are alternative clauses
                if (this.goal.numclauses() === 0) {
                    let tz;
                    const key = func + "/" + arity;
                    if ((tz = this.db.get(key)) !== null && tz !== undefined) {
                        this.goal.definer = tz.definer;
                    }
                }

                // Push choicepoint if there are alternatives
                if (this.goal.numclauses() > clausenum) {
                    this.stack.push(new ChoicePoint(clausenum + 1, this.goal));
                }

                // Get the clause to try
                if (clausenum > this.goal.numclauses()) {
                    clause = this.failgoal;
                    IO.diagnostic(func + "/" + arity + " undefined!");
                    clause = new TermList(new Term("fail", 0), this.goal);
                    clause.resolve(this.db);
                } else {
                    clause = this.goal.definer.termListAt(clausenum - 1);
                }

                clausenum = 1; // Reset for next goal

                // Attempt unification
                vars = new Array(500); // Arbitrary limit
                if (clause.term.refresh(vars).unify(this.goal.term, this.stack)) {
                    clause = clause.next;

                    // Refresh clause and copy
                    if (clause !== null) {
                        ts1 = new TermList(clause.term.refresh(vars), null, clause);
                        ts2 = ts1;
                        clause = clause.next;

                        while (clause !== null) {
                            ts1.next = new TermList(clause.term.refresh(vars), null, clause);
                            ts1 = ts1.next;
                            clause = clause.next;
                        }

                        // Splice together refreshed clause and other goals
                        ts1.next = this.goal.next;
                        this.goal = ts2;

                        // For GC - drop references
                        t = null;
                        ts1 = null;
                        ts2 = null;
                        vars = null;
                        clause = null;
                        nextclause = null;
                        func = null;
                    } else {
                        // Matching against fact
                        this.goal = this.goal.next;
                    }
                } else {
                    // Unification failed - backtrack
                    this.goal = this.goal.next;
                    found = false;

                    while (this.stack.length > 0) {
                        o = this.stack.pop();

                        if (o instanceof Term) {
                            o.unbind();
                        } else if (o instanceof ChoicePoint) {
                            cp = o;
                            this.goal = cp.goal;
                            clausenum = cp.clausenum;
                            found = true;
                            break;
                        }
                    }

                    // Stack is empty and no choice point found - fail
                    if (!found) {
                        this.done = true;
                        return "No.";
                    }
                }
            }
            // Built-in predicates
            else if (func === "_print" && arity === 1) {
                const output = this.goal.term.getarg(0).toString();
                if (this.all_results) {
                    if (this.consoleIO === this.printIO) {
                        this.buffer += output;
                    } else {
                        this.printIO.prologprint(output);
                    }
                } else {
                    this.printIO.prologprint(output);
                }
                this.goal = this.goal.next;
            }
            else if (func === "_nl" && arity === 0) {
                const eol = "\n";
                if (this.all_results) {
                    if (this.consoleIO === this.printIO) {
                        this.buffer += eol;
                    } else {
                        this.printIO.prologprint(eol);
                    }
                } else {
                    this.printIO.prologprint(eol);
                }
                this.goal = this.goal.next;
            }
            else if (func === "_concat" && arity === 2) {
                const concatResult = new Term(this.goal.term.getarg(0).toSString(), 0);
                if (!this.goal.term.getarg(1).unify(concatResult, this.stack)) {
                    this.goal = new TermList(new Term("fail", 0), this.goal);
                    this.goal.resolve(this.db);
                } else {
                    this.goal = this.goal.next;
                }
            }
            else if (func === "_xmlparse" && arity === 2) {
                // XML parsing
                const filename = this.goal.term.getarg(0).getfunctor();
                let xmlTerm = null;

                // Try to load and parse XML file
                try {
                    // Check if we have XML content in a cache or try to fetch it
                    xmlTerm = this._loadXMLForParse(filename);
                } catch (e) {
                    IO.diagnostic("xmlparse/2: Cannot load " + filename + " - " + e.message);
                }

                if (xmlTerm !== null) {
                    // Insert parsed XML into database
                    this.insertTerm(xmlTerm);

                    // Unify with second argument
                    if (!this.goal.term.getarg(1).unify(xmlTerm, this.stack)) {
                        this.goal = new TermList(new Term("fail", 0), this.goal);
                        this.goal.resolve(this.db);
                    } else {
                        this.goal = this.goal.next;
                    }
                } else {
                    this.goal = new TermList(new Term("fail", 0), this.goal);
                    this.goal.resolve(this.db);
                }
            }
            else if (func === "_call" && arity === 1) {
                const templist = new TermList(this.goal.term.getarg(0), null);
                templist.resolve(this.db);
                templist.next = this.goal.next;
                this.goal = templist;
            }
            else if (func === "_assert" && arity === 1) {
                const templist = new TermList(this.goal.term.getarg(0));
                try {
                    ParseString.passert(templist, this.db);
                    this.goal = this.goal.next;
                } catch (e) {
                    this.goal = new TermList(new Term("fail", 0), this.goal);
                    this.goal.resolve(this.db);
                }
            }
            else if (func === "_cut" && arity === 0) {
                // Clear all choicepoints
                const tempstack = [];
                while (this.stack.length > 0) {
                    o = this.stack.pop();
                    if (!(o instanceof ChoicePoint)) {
                        tempstack.push(o);
                    }
                }
                while (tempstack.length > 0) {
                    this.stack.push(tempstack.pop());
                }
                this.goal = this.goal.next;
            }
            else if (func === "_onceenter" && arity === 0) {
                this.stack.push(new OnceMark());
                this.goal = this.goal.next;
            }
            else if (func === "_onceleave" && arity === 0) {
                // Find mark, remove mark and all choicepoints above it
                const tempstack = [];
                o = this.stack.pop();
                while (!(o instanceof OnceMark)) {
                    if (!(o instanceof ChoicePoint)) {
                        tempstack.push(o);
                    }
                    o = this.stack.pop();
                }
                while (tempstack.length > 0) {
                    this.stack.push(tempstack.pop());
                }
                this.goal = this.goal.next;
            }
            else if (func === "_math" && arity === 4) {
                // Math operations
                let a1 = 1, a2 = 2, npos = 3;
                let q;
                const op = this.goal.term.getarg(0).toString();

                if (this.goal.term.getarg(1).isDouble() && this.goal.term.getarg(2).isDouble()) {
                    const v1 = this.goal.term.getarg(1).getFloat();
                    const v2 = this.goal.term.getarg(2).getFloat();

                    if (op === "add") q = new Term(v1 + v2);
                    else if (op === "subtract") q = new Term(v1 - v2);
                    else if (op === "multiply") q = new Term(v1 * v2);
                    else if (op === "divide") q = new Term(v1 / v2);
                    else if (op === "power") q = new Term(Math.pow(v1, v2));
                    else q = new Term("fail", 0);
                } else if (this.goal.term.getarg(1).isDouble() && this.goal.term.getarg(3).isDouble()) {
                    const v1 = this.goal.term.getarg(1).getFloat();
                    const v3 = this.goal.term.getarg(3).getFloat();

                    if (op === "add") q = new Term(v3 - v1);
                    else if (op === "subtract") q = new Term(v1 - v3);
                    else if (op === "multiply") q = new Term(v3 / v1);
                    else if (op === "divide") q = new Term(v1 / v3);
                    else if (op === "power") q = new Term(Math.log(v3) / Math.log(v1));
                    else q = new Term("fail", 0);
                    npos = 2;
                } else if (this.goal.term.getarg(2).isDouble() && this.goal.term.getarg(3).isDouble()) {
                    const v2 = this.goal.term.getarg(2).getFloat();
                    const v3 = this.goal.term.getarg(3).getFloat();

                    if (op === "add") q = new Term(v3 - v2);
                    else if (op === "subtract") q = new Term(v2 + v3);
                    else if (op === "multiply") q = new Term(v3 / v2);
                    else if (op === "divide") q = new Term(v3 * v2);
                    else if (op === "power") q = new Term(Math.pow(v3, 1 / v2));
                    else q = new Term("fail", 0);
                    npos = 1;
                } else {
                    q = new Term("fail", 0);
                }

                if (this.goal.term.getarg(npos).unify(q, this.stack)) {
                    this.goal = this.goal.next;
                } else {
                    // Backtrack
                    this.goal = this.goal.next;
                    found = false;
                    while (this.stack.length > 0) {
                        o = this.stack.pop();
                        if (o instanceof Term) {
                            o.unbind();
                        } else if (o instanceof ChoicePoint) {
                            cp = o;
                            this.goal = cp.goal;
                            clausenum = cp.clausenum;
                            found = true;
                            break;
                        }
                    }
                    if (!found) {
                        return "No.";
                    }
                }
            }
            else {
                IO.diagnostic("Unknown builtin: " + func + "/" + arity);
                this.goal = this.goal.next;
            }
        }
    }

    /**
     * Run the query with all solutions
     * @returns {string} - The result
     */
    runAllSolutions() {
        let r = this.run(false);
        let out = r;
        let nsolutions = 0;
        this.buffer = "";

        if (this.all_results) {
            IO.prologprint("Please wait... finding all solutions\n\n");
        }

        while (!this.done) {
            out += this.buffer;
            this.buffer = "";
            IO.prologprint(" " + (++nsolutions));
            if (nsolutions % 15 === 0) IO.prologprint("\n");

            this.goal = new TermList(new Term("fail", 0), this.goal);
            this.goal.resolve(this.db);
            r = this.run(false);
            out += "\n" + r;
        }

        IO.prologprint("\n\n");
        out += " - Done.";
        this.consoleIO.result(out);
        return out;
    }

    /**
     * Used from the GUI when the user hits "more"
     */
    more() {
        this.goal = new TermList(new Term("fail", 0), this.goal);
        this.goal.resolve(this.db);
        this.time = Date.now();
        return this.run(false);
    }

    /**
     * Insert a term into the database
     * @param {Term} q - The term to insert
     */
    insertTerm(q) {
        try {
            ParseString.passert(new TermList(q), this.db);
        } catch (e) {
            IO.error("Engine.insertTerm", e.message);
        }
    }

    /**
     * Load and parse XML file for xmlparse/2
     * @private
     * @param {string} filename - The XML filename
     * @returns {Term|null} - The parsed XML term or null if failed
     */
    _loadXMLForParse(filename) {
        // Check if we have a global XML cache
        if (window._xmlCache && window._xmlCache[filename]) {
            return XMLPrologHandler.parseXMLString(window._xmlCache[filename]);
        }

        // Try to load from the js directory
        // Note: This is a synchronous approach for compatibility
        // In production, you'd want to use async loading
        IO.diagnostic("xmlparse/2: Please use loadXML() in main.js to preload XML files first");
        return null;
    }
}

/**
 * Run a query synchronously
 * @param {string} queryString - The query string
 * @param {string} programString - The program string
 * @param {PrologIO} outputIO - The output IO object
 * @returns {string} - The result
 */
function runQuery(queryString, programString, outputIO) {
    try {
        // Parse the query
        const queryList = "[" + queryString + "]";
        const ps = new ParseString(queryList, outputIO);
        const queryTerm = new Term(ps);

        // Parse the program
        const db = new Map();
        ParseString.consult(programString, db, outputIO);

        // Create and run engine
        const engine = new Engine(queryTerm, db, outputIO);
        const result = engine.all_results ? engine.runAllSolutions() : engine.run(false);

        return result;
    } catch (e) {
        IO.error("runQuery", e.message);
        return "Error: " + e.message;
    }
}

/**
 * Run a query asynchronously
 * @param {string} queryString - The query string
 * @param {string} programString - The program string
 * @param {PrologIO} outputIO - The output IO object
 * @param {Function} callback - The callback function
 */
function runQueryAsync(queryString, programString, outputIO, callback) {
    setTimeout(() => {
        const result = runQuery(queryString, programString, outputIO);
        if (callback) callback(result);
    }, 10);
}
