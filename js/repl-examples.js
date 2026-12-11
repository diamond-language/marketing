// The homepage REPL's narrated examples. Each step is typed into the REPL and run; its note
// shows in a bubble above the lines it typed. Outputs come from running them, never from here:
// tests/repl.test.mjs runs every step against the shipped module.
//
// They play in this order, the first as soon as the page has loaded the interpreter (js/repl.js).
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
        note: 'Make one with new. to_s shows its fields.',
        code: 'a = Point.new(1, 2)\na.to_s()',
      },
      {
        note: '== compares field by field, so a separate Point(1, 2) is equal.',
        code: 'a == Point.new(1, 2)',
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
        note: 'The tables come from migrations: named steps that each run once, in order. Add a new one for every change.',
        code: 'def migrations() = [\n  ["001_users", ["CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL)"]]\n]',
      },
      {
        note: 'At start-up the app opens its database and migrates it. This one is in memory and lives only in this page.',
        code: 'db = Mjolnir.open_sqlite(":memory:")\nMjolnir::Migrations.run(db, migrations())',
      },
      {
        note: 'Rows come back as plain structs. The schema names the table, its column types and how to build a User from a row.',
        code: 'struct User(id: Int, name: String)\nend\ndef build_user(row) = User.new(row["id"], row["name"])\nusers = Mjolnir::Schema.new("users", {"id": :int, "name": :string}, build_user)',
      },
      {
        note: 'The Repo does every read and write.',
        code: 'repo = Mjolnir::Repo.new(db)',
      },
      {
        note: 'A changeset keeps only the permitted fields and validates them, so "admin" is dropped. save inserts it and says what happened.',
        code: 'def save(repo, users, form)\n  changes = Mjolnir::Changeset.cast(users, nil, form, ["name"]).validate_required(["name"])\n  result = repo.insert(changes)\n  case result\n  when Mjolnir::Ok then "saved #{result.value()}"\n  when Mjolnir::Err then "rejected: #{result.error().errors()}"\n  end\nend',
      },
      {
        note: 'Saved, with the id the database gave it.',
        code: 'save(repo, users, {"name": "Ada", "admin": true})',
      },
      {
        note: 'A blank name never reaches the database.',
        code: 'save(repo, users, {"name": ""})',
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
