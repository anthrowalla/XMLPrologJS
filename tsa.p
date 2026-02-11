loadx(X) :- xmlparse("Tsa17.xml",X).

procdoc([],X) :- cut.
procdoc([text(X)|R],true) :- write(X), cut, procdoc(R,true).
procdoc([text(X)|R],false) :- cut, procdoc(R,false).
procdoc([X|R],S) :- dodoc(X), cut, procdoc(R,S).
procdoc(X,Y) :- write("*****"),write(X),write("*****").
dodoc(X) :- element("Chaptertitle",X,B,C,contents(D)), cut, write("A Chapter Title -- "), procdoc(D,true),nl.
dodoc(X) :- element("Note",X,B,C,contents(D)), cut, write("Note-- "), procdoc(D,true),nl.
dodoc(X) :- element(A,X,B,C,contents(D)),cut, procdoc(D,false).
dodoc(X) :- element(A,X,B,C,contents(D)),cut, writelem(A), procdoc(D,true), writeclose(A).
dodoc(X) :- element(A,X,B,C,contents), writeempty(A).

writelem(X) :- write("<"), write(X), write(">").
writeclose(X) :- write("</"), write(X), write(">").
writeempty(X) :- write("<"), write(X), write("/>").