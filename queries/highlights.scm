; Literals ---------------------------------------------------------------

(comment) @comment @spell

(string) @string

(number) @number

(nil) @constant.builtin

((identifier) @boolean
  (#any-of? @boolean "true" "false"))

((identifier) @constant.builtin
  (#eq? @constant.builtin "null"))

; Types ------------------------------------------------------------------

(primitive_type) @type.builtin

((identifier) @type.builtin
  (#any-of? @type.builtin "boolean" "char"))

(variable_declaration type: (identifier) @type)
(constant_declaration type: (identifier) @type)
(field_declaration type: (identifier) @type)
(parameter type: (identifier) @type)
(function_definition return_type: (identifier) @type)
(pointer_type target: (identifier) @type)
(array_type element: (identifier) @type)
(type_declaration type: (identifier) @type)

(type_declaration name: (identifier) @type.definition)

; Names ------------------------------------------------------------------

(program name: (identifier) @module)

(constant_declaration name: (identifier) @constant)

(parameter name: (identifier) @variable.parameter)

(field_identifier) @variable.member
(field_declaration name: (identifier) @variable.member)

(function_definition name: (identifier) @function)

(call_expression function: (identifier) @function.call)

(builtin) @function.builtin

; Keywords ---------------------------------------------------------------

[
  "program"
  "endprogram"
  "dictionary"
  "kamus"
  "algorithm"
  "algoritma"
  "end"
] @keyword

; `algoritma` with no preceding `kamus` block
(algorithm) @keyword

[
  "type"
  "const"
  "constant"
] @keyword.type

[
  "function"
  "endfunction"
  "ENDFUNCTION"
  "procedure"
  "PROCEDURE"
  "prosedur"
  "PROSEDUR"
  "endprocedure"
  "ENDPROCEDURE"
  "endprosedur"
  "ENDPROSEDUR"
] @keyword.function

"return" @keyword.return

[
  "if"
  "then"
  "elif"
  "else"
  "endif"
  "depend"
  "DEPEND"
  "on"
  "ON"
  "enddependon"
  "ENDDEPENDON"
  "default"
] @keyword.conditional

[
  "for"
  "to"
  "downto"
  "DOWNTO"
  "step"
  "do"
  "endfor"
  "while"
  "endwhile"
  "repeat"
  "until"
] @keyword.repeat

[
  (break_statement)
  (continue_statement)
] @keyword.repeat

[
  "in"
  "IN"
  "out"
  "OUT"
  "inout"
  "INOUT"
] @keyword.modifier

[
  "array"
  "of"
  "pointer"
  "POINTER"
] @keyword.type

; `to` in `pointer to T` is a type keyword, not a loop keyword.
(pointer_type "to" @keyword.type)

[
  "and"
  "AND"
  "or"
  "OR"
  "not"
  "NOT"
  "div"
  "DIV"
  "mod"
  "MOD"
] @keyword.operator

; Operators / punctuation -------------------------------------------------

[
  "<-"
  "←"
  "="
  "->"
  "→"
  "=="
  "!="
  "<"
  "<="
  ">"
  ">="
  "+"
  "-"
  "*"
  "/"
  "**"
  "%"
  "&&"
  "||"
  "!"
  "&"
  "|"
  "^"
  "~"
  "<<"
  ">>"
  ".."
] @operator

; `<` `>` around struct fields are brackets, not comparisons.
(struct_type [ "<" ">" ] @punctuation.bracket)

[ "(" ")" "[" "]" ] @punctuation.bracket

[ "," ":" "." ] @punctuation.delimiter
