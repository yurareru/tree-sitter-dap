/**
 * @file DAP pseudocode grammar for tree-sitter
 *
 * Modeled on the reference implementation's lexer and parser
 * (github.com/rafiathallah3/dap, internal/lexer + internal/parser).
 * Keywords are case-sensitive; only the spellings the lexer accepts are listed.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  logical: 1, // and / or share one level, left-assoc
  not: 2,
  compare: 3,
  bit_or: 4,
  bit_xor: 5,
  bit_and: 6,
  shift: 7,
  add: 8,
  mul: 9,
  unary: 10,
  power: 11,
  postfix: 12,
};

// Builtin functions (tools.BuiltinFunctions). They can be called without
// parentheses: `output "x", y`.
const BUILTINS = [
  'print', 'PRINT', 'write', 'WRITE', 'output', 'OUTPUT',
  'read', 'READ', 'input', 'INPUT',
  'panjang', 'PANJANG', 'Panjang', 'length', 'LENGTH', 'len',
  'bulat', 'BULAT', 'Bulat', 'round', 'ROUND',
  'isNumber', 'is_number', 'ISNUMBER',
  'isString', 'is_string', 'ISSTRING',
  'append', 'APPEND',
  'tulis', 'TULIS', 'masukan', 'MASUKAN',
  'outputRet', 'output_ret', 'printRet', 'print_ret',
  'inputBaris', 'input_baris', 'INPUTBARIS', 'inputbaris',
  'konversiKeString', 'konversi_ke_string', 'KONVERSIKESTRING', 'konversikestring',
  'allocate', 'ALLOCATE', 'alokasi', 'ALOKASI',
  'deallocate', 'DEALLOCATE', 'dealokasi', 'DEALOKASI',
];

const ARROW_LEFT = choice('<-', '←');
const ARROW_RIGHT = choice('->', '→');

const kw = {
  program: 'program',
  endprogram: 'endprogram',
  dictionary: choice('dictionary', 'kamus'),
  algorithm: choice('algorithm', 'algoritma'),
  constant: choice('const', 'constant'),
  function: 'function',
  procedure: choice('procedure', 'PROCEDURE', 'prosedur', 'PROSEDUR'),
  end_function: choice('end', 'endfunction', 'ENDFUNCTION'),
  end_procedure: choice('end', 'endprocedure', 'ENDPROCEDURE', 'endprosedur', 'ENDPROSEDUR'),
  depend: choice('depend', 'DEPEND'),
  on: choice('on', 'ON'),
  end_depend: choice('end', 'enddependon', 'ENDDEPENDON'),
  downto: choice('downto', 'DOWNTO'),
  pointer: choice('pointer', 'POINTER'),
  nil: choice('nil', 'NIL'),
  and: choice('and', 'AND', '&&'),
  or: choice('or', 'OR', '||'),
  not: choice('not', 'NOT', '!'),
  div: choice('div', 'DIV'),
  mod: choice('mod', 'MOD', '%'),
  in: choice('in', 'IN'),
  out: choice('out', 'OUT'),
  inout: choice('inout', 'INOUT'),
};

/**
 * @param {RuleOrLiteral} sep
 * @param {RuleOrLiteral} rule
 */
const sepBy1 = (sep, rule) => seq(rule, repeat(seq(sep, rule)));

module.exports = grammar({
  name: 'dap',

  word: $ => $.identifier,

  extras: $ => [/[ \t\r\f]/, $.comment],

  conflicts: $ => [
    // `function f(x) -> T` (block, return type) vs `function f(x) -> expr` (one-liner).
    [$._type, $._primary],
    // `if c then stmt` is a one-liner, or the first line of a block closed by `endif`.
    [$._if_inline, $._branch_body],
    [$._if_inline],
    // `output [1]` / `output (x)`: paren-less builtin call vs indexing or a call.
    [$.command_call, $._primary],
  ],

  rules: {
    source_file: $ => repeat(choice($.program, $._statement, $._newline)),

    program: $ => seq(
      kw.program,
      field('name', $.identifier),
      $._newline,
      optional($._block),
      kw.endprogram,
    ),

    _newline: _ => /\n|;/,

    // A run of lines. Each line is an optional statement plus its terminator.
    _block: $ => repeat1(seq(optional($._statement), $._newline)),

    _statement: $ => choice(
      $.dictionary,
      $.algorithm,
      $.function_definition,
      $.if_statement,
      $.for_statement,
      $.while_statement,
      $.repeat_statement,
      $.depend_statement,
      $.return_statement,
      $.break_statement,
      $.continue_statement,
      $.assignment,
      $.command_call,
      $.expression_statement,
    ),

    expression_statement: $ => $._expression,

    // ---------------------------------------------------------------- dictionary

    dictionary: $ => seq(
      kw.dictionary,
      $._newline,
      repeat(seq(optional($._declaration), $._newline)),
      kw.algorithm,
    ),

    // `algoritma` on its own (program without a dictionary).
    algorithm: _ => kw.algorithm,

    _declaration: $ => choice(
      $.variable_declaration,
      $.constant_declaration,
      $.type_declaration,
      $.function_definition,
    ),

    variable_declaration: $ => seq(
      sepBy1(',', field('name', $.identifier)),
      ':',
      field('type', $._type),
    ),

    constant_declaration: $ => seq(
      kw.constant,
      field('name', $.identifier),
      optional(seq(':', field('type', $._type))),
      choice('=', ARROW_LEFT),
      field('value', $._expression),
    ),

    type_declaration: $ => seq(
      'type',
      field('name', $.identifier),
      choice(
        seq(':', field('type', $._type)),
        field('type', $.struct_type),
      ),
    ),

    // --------------------------------------------------------------------- types

    _type: $ => choice(
      $.primitive_type,
      $.identifier,
      $.array_type,
      $.pointer_type,
      $.struct_type,
    ),

    primitive_type: _ => choice('integer', 'real', 'string'),

    array_type: $ => seq(
      'array',
      '[',
      field('start', $._expression),
      '..',
      field('end', $._expression),
      ']',
      'of',
      field('element', $._type),
    ),

    pointer_type: $ => seq(kw.pointer, 'to', field('target', $._type)),

    struct_type: $ => seq(
      '<',
      repeat(choice($.field_declaration, ',', $._newline)),
      '>',
    ),

    field_declaration: $ => seq(
      field('name', $.identifier),
      ':',
      field('type', $._type),
    ),

    // ----------------------------------------------------- functions / procedures

    function_definition: $ => seq(
      choice(kw.function, kw.procedure),
      optional(field('name', choice($.identifier, alias($.builtin, $.identifier)))),
      field('parameters', $.parameters),
      choice(
        seq(
          optional(seq(choice(':', ARROW_RIGHT), field('return_type', $._type))),
          $._newline,
          optional(field('body', alias($._block, $.block))),
          choice(kw.end_function, kw.end_procedure, 'endif'),
        ),
        // One-liner: `function sq(x) -> x * x`
        seq(ARROW_RIGHT, field('body', $._expression)),
      ),
    ),

    parameters: $ => seq('(', optional(sepBy1(',', $.parameter)), ')'),

    parameter: $ => seq(
      optional(field('mode', $.parameter_mode)),
      field('name', $.identifier),
      optional(seq(':', field('type', $._type))),
    ),

    parameter_mode: _ => choice(
      seq(kw.in, optional(seq('/', kw.out))),
      kw.out,
      kw.inout,
    ),

    // ------------------------------------------------------------- control flow

    if_statement: $ => choice($._if_inline, $._if_block),

    _if_inline: $ => prec.dynamic(1, seq(
      'if',
      field('condition', $._expression),
      optional($._newline),
      'then',
      field('consequence', $._statement),
      optional(seq('else', field('alternative', $._statement))),
    )),

    _if_block: $ => seq(
      'if',
      field('condition', $._expression),
      optional($._newline),
      'then',
      field('consequence', alias($._branch_body, $.block)),
      repeat($.elif_clause),
      optional($.else_clause),
      choice('end', 'endif'),
    ),

    // Either `then NL ...lines` or `then stmt NL ...lines`.
    _branch_body: $ => choice(
      seq($._newline, optional($._block)),
      seq($._statement, $._newline, optional($._block)),
    ),

    // `else if` chains share the outer `endif`, so treat them like `elif`.
    elif_clause: $ => prec(1, seq(
      choice('elif', seq('else', 'if')),
      field('condition', $._expression),
      optional($._newline),
      'then',
      field('consequence', alias($._branch_body, $.block)),
    )),

    else_clause: $ => seq('else', field('body', alias($._branch_body, $.block))),

    for_statement: $ => seq(
      'for',
      field('variable', $.identifier),
      choice('=', ARROW_LEFT),
      field('start', $._expression),
      choice('to', kw.downto),
      field('end', $._expression),
      optional(seq('step', field('step', $._expression))),
      'do',
      choice(
        seq($._newline, optional(field('body', alias($._block, $.block))), choice('end', 'endfor')),
        field('body', $._statement),
      ),
    ),

    while_statement: $ => seq(
      'while',
      field('condition', $._expression),
      'do',
      choice(
        seq($._newline, optional(field('body', alias($._block, $.block))), choice('end', 'endwhile')),
        field('body', $._statement),
      ),
    ),

    repeat_statement: $ => seq(
      'repeat',
      choice(
        seq($._newline, optional(field('body', alias($._block, $.block)))),
        field('body', $._statement),
      ),
      choice('until', 'end'),
      field('condition', $._expression),
    ),

    depend_statement: $ => seq(
      kw.depend,
      kw.on,
      optional(field('value', $._expression)),
      $._newline,
      repeat(seq(optional(choice($.depend_case, $._statement)), $._newline)),
      kw.end_depend,
    ),

    depend_case: $ => seq(
      field('value', choice($._expression, 'default')),
      ':',
      optional(field('body', $._statement)),
    ),

    return_statement: $ => prec.right(seq('return', optional($._expression))),
    break_statement: _ => 'break',
    continue_statement: _ => 'continue',

    assignment: $ => seq(
      field('left', $._expression),
      choice('=', ARROW_LEFT),
      field('right', $._expression),
    ),

    // Builtins take arguments without parentheses: `output "Total:", n`
    command_call: $ => prec.right(seq(
      field('function', $.builtin),
      field('arguments', $.arguments),
    )),

    arguments: $ => prec.right(sepBy1(',', $._expression)),

    // --------------------------------------------------------------- expressions

    _expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $._postfix,
    ),

    binary_expression: $ => {
      /** @type {[number, RuleOrLiteral][]} */
      const table = [
        [PREC.logical, choice(kw.and, kw.or)],
        [PREC.compare, choice('==', '!=', '<', '<=', '>', '>=')],
        [PREC.bit_or, '|'],
        [PREC.bit_xor, '^'],
        [PREC.bit_and, '&'],
        [PREC.shift, choice('<<', '>>')],
        [PREC.add, choice('+', '-')],
        [PREC.mul, choice('*', '/', kw.div, kw.mod)],
      ];
      return choice(
        ...table.map(([p, op]) => prec.left(p, seq(
          field('left', $._expression),
          field('operator', op),
          field('right', $._expression),
        ))),
        prec.right(PREC.power, seq(
          field('left', $._expression),
          field('operator', '**'),
          field('right', $._expression),
        )),
      );
    },

    unary_expression: $ => choice(
      prec(PREC.not, seq(field('operator', kw.not), field('operand', $._expression))),
      prec(PREC.unary, seq(
        field('operator', choice('+', '-', '~', '*', '&')),
        field('operand', $._expression),
      )),
    ),

    _postfix: $ => choice(
      $.call_expression,
      $.index_expression,
      $.member_expression,
      $.pointer_member_expression,
      $._primary,
    ),

    call_expression: $ => prec(PREC.postfix, seq(
      field('function', choice($._postfix, $.builtin)),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => prec(1, seq('(', optional(sepBy1(',', $._expression)), ')')),

    index_expression: $ => prec(PREC.postfix, seq(
      field('object', $._postfix),
      '[',
      field('index', $._expression),
      ']',
    )),

    member_expression: $ => prec(PREC.postfix, seq(
      field('object', $._postfix),
      '.',
      field('field', alias($.identifier, $.field_identifier)),
    )),

    pointer_member_expression: $ => prec(PREC.postfix, seq(
      field('object', $._postfix),
      ARROW_RIGHT,
      field('field', alias($.identifier, $.field_identifier)),
    )),

    _primary: $ => choice(
      $.identifier,
      $.builtin,
      $.number,
      $.string,
      $.nil,
      $.list,
      $.parenthesized_expression,
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    list: $ => seq('[', optional(sepBy1(',', $._expression)), ']'),

    // ------------------------------------------------------------------ tokens

    builtin: _ => choice(...BUILTINS),

    nil: _ => kw.nil,

    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,

    number: _ => /\d+(\.\d+)?/,

    string: _ => choice(
      /"([^"\\]|\\.)*"/,
      /'([^'\\]|\\.)*'/,
    ),

    comment: _ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
      /\{\{([^}]|\}[^}])*\}\}/,
      /\{[^}]*\}/,
    )),
  },
});
