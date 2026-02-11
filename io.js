/**
 * IO.js - Centralized Input/Output Handling
 *
 * Provides centralized I/O for diagnostics, errors, and output
 */

class IO {
    static ioref = null;
    static outputBuffer = "";

    /**
     * Set the IO reference
     * @param {PrologIO} p - The PrologIO object
     */
    static setIO(p) {
        IO.ioref = p;
    }

    /**
     * Get the current IO reference
     * @returns {PrologIO} - The current PrologIO object
     */
    static getIO() {
        if (IO.ioref === null) {
            IO.ioref = new PrologIO();
        }
        return IO.ioref;
    }

    /**
     * Write an error message
     * @param {string} caller - The calling function
     * @param {string} mesg - The error message
     */
    static error(caller, mesg) {
        IO.getIO().write("ERROR: in " + caller + " : " + mesg + "\n");
    }

    /**
     * Write a fatal error message
     * @param {string} caller - The calling function
     * @param {string} mesg - The error message
     */
    static fatalerror(caller, mesg) {
        IO.getIO().write("FATAL ERROR: in " + caller + " : " + mesg + "\n");
        throw new Error(mesg); // Instead of System.exit(1)
    }

    /**
     * Write a result message
     * @param {string} s - The result message
     */
    static result(s) {
        IO.getIO().write(s + "  \n");
        IO.getIO().select();
    }

    /**
     * Write a diagnostic message
     * @param {string} s - The diagnostic message
     */
    static diagnostic(s) {
        IO.getIO().write("*** " + s + "\n");
    }

    /**
     * Write a trace message
     * @param {string} s - The trace message
     */
    static trace(s) {
        IO.getIO().write(s + "\n");
    }

    /**
     * Write Prolog output
     * @param {string} s - The output string
     */
    static prologprint(s) {
        IO.getIO().write(s);
    }

    /**
     * Clear the output buffer
     */
    static clear() {
        IO.outputBuffer = "";
        if (IO.ioref && IO.ioref.clear) {
            IO.ioref.clear();
        }
    }
}

/**
 * PrologIO class for handling I/O to various targets
 */
class PrologIO {
    /**
     * Create a PrologIO object
     * @param {Object} ioObj - The I/O object (TextArea, string buffer, etc.)
     * @param {boolean} input - Whether this is an input stream
     */
    constructor(ioObj = null, input = false) {
        this.ioObj = ioObj;
        this.type = 0;
        this.input = input;
        this.xmlMode = false;

        if (ioObj === null) {
            this.setIOObject("", false);
        } else {
            this.setIOObject(ioObj, input);
        }
    }

    /**
     * Set the I/O object
     * @param {Object} ioo - The I/O object
     * @param {boolean} inp - Whether this is an input stream
     */
    setIOObject(ioo, inp) {
        this.input = inp;
        this.ioObj = ioo;

        if (typeof ioo === 'string') {
            this.ioObj = ioo; // Store string
            this.type = PrologIO.STRING;
        } else if (ioo === null || ioo === undefined) {
            this.type = PrologIO.NONE;
        } else if (ioo.tagName === 'TEXTAREA') {
            this.type = PrologIO.TEXTAREA;
        } else if (ioo.tagName === 'INPUT') {
            this.type = PrologIO.INPUT;
        } else if (ioo instanceof HTMLElement) {
            this.type = PrologIO.ELEMENT;
        } else {
            this.type = PrologIO.OTHER;
        }
    }

    // Constants for I/O types
    static STRING = 2;
    static TEXTAREA = 3;
    static INPUT = 4;
    static ELEMENT = 5;
    static NONE = 0;
    static OTHER = 99;

    /**
     * Write to the I/O object
     * @param {string} s - The string to write
     */
    write(s) {
        if (this.input || this.ioObj === null) {
            console.log("Not Output IO stream");
            return;
        }

        switch (this.type) {
            case PrologIO.STRING:
                this.ioObj += s;
                break;
            case PrologIO.TEXTAREA:
                this.ioObj.value += s;
                // Auto-scroll to bottom
                this.ioObj.scrollTop = this.ioObj.scrollHeight;
                break;
            case PrologIO.INPUT:
                this.ioObj.value += s;
                break;
            case PrologIO.ELEMENT:
                this.ioObj.textContent += s;
                break;
            case PrologIO.NONE:
                console.log(s);
                break;
            default:
                console.log(s);
        }

        // Also add to buffer
        IO.outputBuffer += s;
    }

    /**
     * Clear the I/O object
     */
    clear() {
        switch (this.type) {
            case PrologIO.STRING:
                this.ioObj = "";
                break;
            case PrologIO.TEXTAREA:
            case PrologIO.INPUT:
                this.ioObj.value = "";
                break;
            case PrologIO.ELEMENT:
                this.ioObj.textContent = "";
                break;
        }
        IO.outputBuffer = "";
    }

    /**
     * Select text in the I/O object (for error highlighting)
     * @param {number} start - Start position
     * @param {number} end - End position
     */
    select(start, end) {
        if (this.ioObj === null) return;

        if (this.type === PrologIO.TEXTAREA || this.type === PrologIO.INPUT) {
            this.ioObj.focus();
            this.ioObj.setSelectionRange(start, end);
        }
    }

    /**
     * Select the end of the I/O object
     */
    select() {
        if (this.ioObj === null) return;

        if (this.type === PrologIO.TEXTAREA) {
            const len = this.ioObj.value.length;
            this.ioObj.focus();
            this.ioObj.setSelectionRange(Math.max(0, len - 2), Math.max(0, len - 1));
        }
    }

    /**
     * Get the text content
     * @returns {string} - The text content
     */
    getText() {
        switch (this.type) {
            case PrologIO.STRING:
                return this.ioObj;
            case PrologIO.TEXTAREA:
            case PrologIO.INPUT:
                return this.ioObj.value;
            case PrologIO.ELEMENT:
                return this.ioObj.textContent;
            default:
                return "";
        }
    }

    /**
     * Set the text content
     * @param {string} text - The text to set
     */
    setText(text) {
        switch (this.type) {
            case PrologIO.STRING:
                this.ioObj = text;
                break;
            case PrologIO.TEXTAREA:
            case PrologIO.INPUT:
                this.ioObj.value = text;
                break;
            case PrologIO.ELEMENT:
                this.ioObj.textContent = text;
                break;
        }
    }

    /**
     * Write an error message
     * @param {string} caller - The calling function
     * @param {string} mesg - The error message
     */
    error(caller, mesg) {
        this.write("ERROR: in " + caller + " : " + mesg + "\n");
    }

    /**
     * Write a fatal error message
     * @param {string} caller - The calling function
     * @param {string} mesg - The error message
     */
    fatalerror(caller, mesg) {
        this.write("FATAL ERROR: in " + caller + " : " + mesg + "\n");
        throw new Error(mesg);
    }

    /**
     * Write a result message
     * @param {string} s - The result message
     */
    result(s) {
        this.write(s + "  \n");
        this.select();
    }

    /**
     * Write a diagnostic message
     * @param {string} s - The diagnostic message
     */
    diagnostic(s) {
        this.write("*** " + s + "\n");
    }

    /**
     * Write a trace message
     * @param {string} s - The trace message
     */
    trace(s) {
        this.write(s + "\n");
    }

    /**
     * Write Prolog output
     * @param {string} s - The output string
     */
    prologprint(s) {
        this.write(s);
    }

    /**
     * Get the output buffer
     * @returns {string} - The accumulated output
     */
    getOutput() {
        return IO.outputBuffer;
    }

    /**
     * Clear the output buffer
     */
    clearOutput() {
        IO.outputBuffer = "";
    }
}

// EOL constant for compatibility
PrologIO.EOL = "\n";
