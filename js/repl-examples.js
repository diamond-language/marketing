// The homepage REPL's narrated examples. Each step is typed into the REPL and run; its note
// shows in a bubble above the lines it typed. Outputs come from running them, never from here:
// tests/repl.test.mjs runs every step against the shipped module.
//
// `types` is the one the page opens on (js/repl.js).
export const EXAMPLES = [
  {
    id: 'types',
    label: 'Types',
    steps: [
      {
        note: 'No annotations: total accepts anything, and nothing checks the argument until the code runs.',
        code: 'def total(prices)\n  puts("adding up #{prices}")\n  prices.sum()\nend',
      },
      {
        note: 'Given an Array of prices, it works.',
        code: 'total([12.5, 7.25])',
      },
      {
        note: 'Given a String by mistake, it starts running and fails partway through.',
        code: 'total("12.50")',
      },
      {
        note: 'The same function with types: the signature says what goes in and what comes out.',
        code: 'def checked_total(prices: Array[Float]) -> Float\n  puts("adding up #{prices}")\n  prices.sum()\nend',
      },
      {
        note: 'The same mistake is caught before anything runs: nothing is printed.',
        code: 'checked_total("12.50")',
      },
      {
        note: 'Annotations take a little more thought up front. Once they are in, they are a contract you no longer have to negotiate.',
        code: 'checked_total([12.5, 7.25])',
      },
    ],
  },
  {
    id: 'nil',
    label: 'Nil checks',
    steps: [
      {
        note: 'find can return nil, and its return type says so.',
        code: 'def find(id: Int) -> String | Nil\n  id > 0 ? "Ada" : nil\nend',
      },
      {
        note: 'greet only accepts a String.',
        code: 'def greet(name: String) -> String = "hello, " + name',
      },
      {
        note: 'Rejected before it runs: find(1) might be nil.',
        code: 'greet(find(1))',
      },
      {
        note: 'Keep the result, and check it first.',
        code: 'name = find(1)',
      },
      {
        note: 'Inside `if name`, name is known to be a String, so this compiles.',
        code: 'greet(name) if name',
      },
    ],
  },
  {
    id: 'classes',
    label: 'Classes',
    steps: [
      {
        note: 'A class with a typed constructor argument. @name is a field of each instance, and speak is a one-line method: its body follows the =.',
        code: 'class Dog\n  def initialize(name: String)\n    @name = name\n  end\n  def speak() = "#{@name} says woof"\nend',
      },
      {
        note: 'new calls initialize, then speak is called on the result.',
        code: 'Dog.new("Rex").speak()',
      },
    ],
  },
  {
    id: 'blocks',
    label: 'Blocks',
    steps: [
      {
        note: 'map runs the block once per element and collects the results.',
        code: 'squares = [1, 2, 3, 4].map() do |n|\n  n * n\nend',
      },
      {
        note: '1 + 4 + 9 + 16.',
        code: 'squares.sum()',
      },
    ],
  },
  {
    id: 'structs',
    label: 'Structs',
    steps: [
      {
        note: 'struct writes the constructor, field readers, == and to_s for you.',
        code: 'struct Point(x: Int, y: Int)\nend',
      },
      {
        note: '== compares field by field, so a separate Point(1, 2) is equal.',
        code: 'a = Point.new(1, 2)\na == Point.new(1, 2)',
      },
      {
        note: 'to_s shows the fields too.',
        code: 'a.to_s()',
      },
    ],
  },
  {
    id: 'mjolnir',
    label: 'Mjolnir',
    steps: [
      {
        note: 'Mjolnir is a data mapper cut, and this page bundles it.',
        code: 'require_cut "mjolnir"',
      },
      {
        note: 'Rows come back as plain structs. build_user turns one database row (a Hash) into a User.',
        code: 'struct User(id: Int, name: String)\nend\ndef build_user(row) = User.new(row["id"], row["name"])',
      },
      {
        note: 'The schema names the table, its column types and the row builder.',
        code: 'users = Mjolnir::Schema.new("users", {"id": :int, "name": :string}, build_user)',
      },
      {
        note: 'An in-memory SQLite database that lives only in this page. The Repo does all reads and writes.',
        code: 'db = SQLite3.open(":memory:")\ndb.execute("CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT)")\nrepo = Mjolnir::Repo.new(db)',
      },
      {
        note: 'cast keeps only the permitted "name" field, and insert saves it.',
        code: 'repo.insert(Mjolnir::Changeset.cast(users, nil, {"name": "Ada"}, ["name"]))',
      },
      {
        note: 'Load every user, then keep just the names.',
        code: 'repo.all(users.query()).map() do |user|\n  user.name()\nend',
      },
    ],
  },
  {
    id: 'errors',
    label: 'Errors',
    steps: [
      {
        note: 'raise stops the function with an exception.',
        code: 'def risky(n)\n  raise ArgumentError.new("negative") if n < 0\n  n\nend',
      },
      {
        note: 'rescue catches the ArgumentError and names it error.',
        code: 'begin\n  risky(-1)\nrescue error: ArgumentError\n  "rescued: " + error.message()\nend',
      },
    ],
  },
];
