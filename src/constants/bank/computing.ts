import type { BankTopic } from "./types";

export const computing: BankTopic[] = [
  {
    slug: "databases",
    topic: "Database Systems",
    category: "Computer Science",
    blurb: "Normal forms, indexes, transactions and SQL",
    keywords: ["database", "databases", "dbms", "sql", "normalization", "indexing", "rdbms", "postgres", "mysql"],
    concepts: [
      {
        concept: "Normalization",
        note: {
          summary: "Normalization splits tables so each fact is stored once. That removes update, insert and delete anomalies at the cost of more joins.",
          example: "Orders(order_id, customer_id, customer_city) repeats the city on every order. Move customer_city into Customers and an address change becomes one update.",
          trick: "The key (1NF), the whole key (2NF), and nothing but the key (3NF).",
        },
        rows: [
          ["What is the main goal of normalizing a relational database?", ["Reducing redundant data", "Encrypting stored data", "Speeding up every query", "Compressing table files"], "Normalization stores each fact once, which removes redundancy and the update anomalies it causes. It can make some reads slower because they need joins.", "Think about what happens when one fact is stored in many rows."],
          ["A table is in 1NF, but a non-key column depends on only part of a composite key. Which normal form does it violate?", ["Second normal form", "First normal form", "Third normal form", "Fourth normal form"], "2NF forbids partial dependencies: every non-key column must depend on the whole composite key.", "The whole key, not a piece of it."],
          ["In R(A, B, C) with key A and dependencies A → B and B → C, which problem keeps R out of 3NF?", ["A transitive dependency", "A partial dependency", "A multivalued dependency", "A missing primary key"], "C depends on A only through B, and B is not a key. That transitive dependency breaks 3NF.", "Follow the chain from the key to C."],
          ["R(A, B, C) has dependencies AB → C and C → B. Which statement is correct?", ["R is in 3NF but not BCNF", "R is in BCNF", "R is in 2NF but not 3NF", "R is not in 2NF"], "Candidate keys are AB and AC, so every attribute is prime and 3NF holds. C → B has a determinant that is not a superkey, so BCNF fails.", "List all candidate keys first, then check whether each determinant is a superkey."],
        ],
      },
      {
        concept: "Indexing",
        note: {
          summary: "An index is a sorted or hashed copy of some columns that lets the database find rows without scanning the table. Reads get faster; writes get slower because the index must be maintained.",
          example: "An index on (last_name, first_name) serves WHERE last_name = 'Rao', but not WHERE first_name = 'Asha' on its own.",
          trick: "A phone book is an index on (surname, first name): useless if you only know the first name.",
        },
        rows: [
          ["What is the main benefit of adding an index to a column?", ["Faster lookups on that column", "Smaller database size", "Faster inserts into the table", "Automatic data backups"], "An index lets the engine find matching rows without a full scan. It takes extra space and slows writes slightly.", "Think of the index at the back of a book."],
          ["Which data structure do most relational databases use for their default index?", ["B-tree", "Hash table", "Linked list", "Binary heap"], "B-trees (usually B+ trees) stay balanced and keep keys sorted, so they support both equality and range lookups.", "It needs to support range queries as well as exact matches."],
          ["A composite index exists on (country, city). Which filter can use it least effectively?", ["WHERE city = 'Pune'", "WHERE country = 'IN'", "WHERE country = 'IN' AND city = 'Pune'", "WHERE country = 'IN' ORDER BY city"], "A B-tree composite index is ordered by its leftmost column first. Filtering on city alone skips that prefix.", "Consider the leftmost-prefix rule."],
          ["When can a query be answered by an index-only scan?", ["When the index contains every column the query needs", "When the table has exactly one index", "When the index is on the primary key", "When the query returns a single row"], "If a covering index holds all referenced columns, the engine can avoid fetching the table rows. (Some engines still check row visibility.)", "What would force the engine to go back to the table?"],
        ],
      },
      {
        concept: "Transactions",
        note: {
          summary: "A transaction groups statements so they succeed or fail together. ACID stands for atomicity, consistency, isolation and durability.",
          example: "Moving money: debit A and credit B. If the credit fails, atomicity rolls back the debit too.",
          trick: "ACID: All or nothing, Consistent rules, Isolated users, Durable on disk.",
        },
        rows: [
          ["In ACID, what does the A stand for?", ["Atomicity", "Availability", "Accuracy", "Authentication"], "Atomicity means a transaction's statements all take effect or none do.", "All or nothing."],
          ["Which ACID property guarantees that committed data survives a crash?", ["Durability", "Isolation", "Consistency", "Atomicity"], "Durability means a commit is recorded on persistent storage, typically through a write-ahead log.", "Think about what 'lasting' means after power is lost."],
          ["Transaction T1 reads a row, T2 updates and commits it, and T1 reads it again and sees a new value. What is this called?", ["Non-repeatable read", "Dirty read", "Phantom read", "Lost update"], "The same row returned different committed values inside one transaction. It is not a dirty read, because T2 had committed.", "The value was committed, and it was the same row both times."],
          ["Under snapshot isolation, two transactions read overlapping data and update different rows, breaking a rule neither would break alone. What is this anomaly?", ["Write skew", "Dirty write", "Cascading abort", "Phantom delete"], "Write skew happens because each transaction checks the rule against its own snapshot and they write disjoint rows, so no write conflict is detected.", "The two doctors who both go off call are the classic example."],
        ],
      },
      {
        concept: "SQL queries",
        note: {
          summary: "SQL is declarative: you describe the rows you want. Logically, FROM and WHERE run before GROUP BY, then HAVING, then SELECT, then ORDER BY.",
          example: "To find cities with over 10 customers: GROUP BY city HAVING COUNT(*) > 10. WHERE cannot do it, because the count does not exist yet.",
          trick: "WHERE filters rows, HAVING filters groups.",
        },
        rows: [
          ["Which SQL clause filters rows before any grouping happens?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], "WHERE is applied to individual rows. HAVING is applied to groups after GROUP BY.", "One clause works on rows, another on groups."],
          ["Which join returns every row from the left table, even with no match on the right?", ["LEFT JOIN", "INNER JOIN", "CROSS JOIN", "SELF JOIN"], "A LEFT JOIN keeps all left rows and fills the right side with NULL where nothing matches.", "The name tells you which side is preserved."],
          ["What does COUNT(email) return when some email values are NULL?", ["The number of rows with a non-NULL email", "The number of all rows", "The number of distinct emails", "NULL"], "COUNT(column) ignores NULLs, while COUNT(*) counts every row.", "How does COUNT(column) differ from COUNT(*)?"],
          ["A subquery returns the values 1, 2 and NULL. What does WHERE x NOT IN (subquery) return for a row where x = 3?", ["No row, because the condition is UNKNOWN", "The row, because 3 is not in the list", "An error about NULL values", "The row, with a NULL column"], "x NOT IN (1, 2, NULL) expands to x <> 1 AND x <> 2 AND x <> NULL. The last comparison is UNKNOWN, so the row is filtered out.", "Expand NOT IN into a chain of <> comparisons."],
        ],
      },
    ],
  },
  {
    slug: "ai",
    topic: "Artificial Intelligence",
    category: "Technology",
    blurb: "Learning paradigms, networks, evaluation and language models",
    keywords: ["ai", "artificial intelligence", "machine learning", "ml", "neural network", "neural networks", "deep learning", "llm", "data science"],
    concepts: [
      {
        concept: "Learning paradigms",
        note: {
          summary: "Supervised learning uses labelled examples, unsupervised learning finds structure without labels, and reinforcement learning learns from rewards.",
          example: "Spam detection from labelled emails is supervised. Grouping customers by behaviour with no labels is unsupervised.",
          trick: "Teacher (supervised), explorer (unsupervised), player with a score (reinforcement).",
        },
        rows: [
          ["Which approach trains a model on examples that include the correct answers?", ["Supervised learning", "Unsupervised learning", "Clustering", "Dimensionality reduction"], "Supervised learning uses labelled data, so the model can compare its predictions with known outputs.", "Think about training data with known outputs."],
          ["Grouping customers into segments with no predefined labels is an example of what?", ["Clustering", "Classification", "Regression", "Reinforcement learning"], "Clustering is unsupervised: it groups similar items without any labels.", "There are no labels, only similarity."],
          ["In reinforcement learning, what does the discount factor control?", ["How much future rewards are worth now", "How fast the weights are updated", "How often the agent explores", "How many states exist"], "A discount factor near 0 makes the agent short-sighted; near 1 it values long-term reward almost as much as immediate reward.", "Would you rather have a reward now or later?"],
          ["Q-learning is called off-policy. Why?", ["It learns the greedy policy's value while following another policy", "It never needs to explore the environment", "It requires a model of the environment", "It updates only at the end of an episode"], "The Q-learning target uses the maximum over next actions, whatever action the behaviour policy actually takes.", "Compare the action used in the update with the action actually taken."],
        ],
      },
      {
        concept: "Neural networks",
        note: {
          summary: "A neural network stacks weighted sums and nonlinear activation functions. Training adjusts the weights by gradient descent, using backpropagation to get the gradients.",
          example: "Without an activation function, three stacked linear layers collapse into one linear layer. Adding ReLU between them lets the network bend.",
          trick: "No nonlinearity, no depth.",
        },
        rows: [
          ["What do the weights in a neural network represent?", ["The strength of connections between neurons", "The number of layers", "The size of the training set", "The speed of the processor"], "Each weight scales an input to a neuron. Training is the process of adjusting these weights.", "Training changes these values."],
          ["Why do neural networks need activation functions such as ReLU?", ["To introduce nonlinearity", "To shuffle the training data", "To reduce the number of layers", "To store the labels"], "Without a nonlinear activation, any stack of linear layers is equivalent to one linear layer.", "What happens if you compose only linear functions?"],
          ["What problem makes early layers of a deep sigmoid network learn very slowly?", ["Vanishing gradients", "Exploding data", "Label leakage", "Class imbalance"], "The sigmoid derivative is at most 0.25, so multiplying many of them during backpropagation shrinks the gradient towards zero.", "The chain rule multiplies many small numbers."],
          ["What does a residual (skip) connection add to a block that computes F(x)?", ["The input x, giving F(x) + x", "The gradient of F(x)", "A second copy of F(x)", "Random noise to x"], "Adding the identity gives gradients a direct path backwards, which makes very deep networks trainable.", "The block only has to learn the difference from identity."],
        ],
      },
      {
        concept: "Model evaluation",
        note: {
          summary: "Evaluate on data the model has not seen. Choose a metric that matches the cost of each error: precision for false alarms, recall for misses.",
          example: "If 1% of patients are ill, always predicting 'healthy' is 99% accurate and has 0% recall.",
          trick: "Precision: of those I flagged, how many were right? Recall: of those I should have flagged, how many did I catch?",
        },
        rows: [
          ["Why is a model tested on data it did not see during training?", ["To estimate how well it generalizes", "To make training faster", "To increase the training accuracy", "To reduce the number of features"], "Held-out data shows whether the model learned a pattern or only memorized its training examples.", "Memorizing the past exam paper is not the same as understanding."],
          ["A model scores 99% on training data and 70% on test data. What is the most likely issue?", ["Overfitting", "Underfitting", "Too little capacity", "A perfect fit"], "A large gap between training and test performance is the classic sign of overfitting.", "Look at the gap, not at either number alone."],
          ["A screening test must miss as few ill patients as possible. Which metric matters most?", ["Recall", "Precision", "Specificity", "Training accuracy"], "Recall is the share of actual positives that are found, so high recall means few missed patients.", "Missing an ill patient is a false negative."],
          ["A classifier has precision 0.5 and recall 1.0. What is its F1 score, to two decimals?", ["0.67", "0.75", "0.50", "0.71"], "F1 = 2PR / (P + R) = 2 × 0.5 × 1 / 1.5 ≈ 0.67. The harmonic mean sits closer to the lower value.", "Use the harmonic mean, not the ordinary average."],
        ],
      },
      {
        concept: "Language models",
        note: {
          summary: "A language model predicts the next token from the tokens so far. Transformers use attention to weigh which earlier tokens matter.",
          example: "In 'The trophy didn't fit in the case because it was too big', attention helps link 'it' to 'trophy'.",
          trick: "Attention asks: which earlier words should I look at right now?",
        },
        rows: [
          ["At its core, what is a large language model trained to predict?", ["The next token in a sequence", "The author of a document", "The truth of a statement", "The translation of a page"], "Pretraining is next-token prediction. Other abilities build on that objective.", "Think about how text is generated, one piece at a time."],
          ["What is it called when a language model states something false with confidence?", ["Hallucination", "Tokenization", "Quantization", "Distillation"], "Hallucination describes fluent output that is not supported by facts or by the given source.", "The model 'sees' something that is not there."],
          ["In a transformer, what does the attention mechanism compute?", ["A weighted combination of other tokens' values", "The length of the input sequence", "A compressed copy of the training data", "The learning rate for each layer"], "Queries are compared with keys to get weights, which are then used to average the values.", "Queries, keys and values."],
          ["Why are attention scores divided by the square root of the key dimension?", ["To keep softmax out of its small-gradient regions", "To make the weights sum to one", "To reduce the number of parameters", "To hide future tokens"], "Dot products grow with dimension. Large values push softmax towards one-hot outputs, where gradients are tiny.", "What does softmax do when one input is much larger than the rest?"],
        ],
      },
    ],
  },
  {
    slug: "algorithms",
    topic: "Algorithms and Data Structures",
    category: "Computer Science",
    blurb: "Complexity, core structures, sorting and graphs",
    keywords: ["algorithm", "algorithms", "data structures", "dsa", "complexity", "big o", "sorting", "graphs", "programming", "coding"],
    concepts: [
      {
        concept: "Complexity",
        note: {
          summary: "Big O describes how running time or memory grows with input size, ignoring constant factors.",
          example: "Doubling n doubles the work of an O(n) loop, quadruples an O(n²) loop, and adds one step to an O(log n) search.",
          trick: "Halving each step means log n. A loop in a loop means n².",
        },
        rows: [
          ["What is the time complexity of reading an array element by its index?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], "The address is computed directly from the index, so the time does not depend on array length.", "Does it take longer in a bigger array?"],
          ["What is the worst-case time complexity of binary search on n sorted items?", ["O(log n)", "O(n)", "O(1)", "O(n log n)"], "Each comparison halves the remaining range, so about log₂ n steps are enough.", "How many times can you halve n?"],
          ["Which function grows fastest as n becomes large?", ["2ⁿ", "n³", "n² log n", "1000n²"], "Exponential growth eventually exceeds every polynomial, whatever the constants.", "Constants do not matter in the long run."],
          ["By the master theorem, what is the solution of T(n) = 2T(n/2) + n?", ["Θ(n log n)", "Θ(n)", "Θ(n²)", "Θ(log n)"], "The work per level is n and there are log n levels, so the total is Θ(n log n). Merge sort follows this recurrence.", "How much work happens per level, and how many levels are there?"],
        ],
      },
      {
        concept: "Data structures",
        note: {
          summary: "Pick a structure by the operation you need to be fast: hash tables for lookup by key, heaps for the minimum, trees for sorted order.",
          example: "A browser's back button is a stack: the last page you left is the first you return to.",
          trick: "Stack of plates is last in, first out. Queue at a shop is first in, first out.",
        },
        rows: [
          ["Which data structure works on a last-in, first-out basis?", ["Stack", "Queue", "Linked list", "Tree"], "A stack pushes and pops at the same end, so the newest item leaves first.", "Think of a pile of plates."],
          ["What is the average time to look up a key in a well-designed hash table?", ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "With a good hash function and a bounded load factor, a lookup checks a constant number of entries on average.", "The key's position is computed, not searched for."],
          ["In a binary min-heap with n items, how long does removing the minimum take?", ["O(log n)", "O(1)", "O(n)", "O(n log n)"], "Reading the minimum is O(1), but removing it moves the last item to the root and sifts it down the tree's height.", "The heap must be repaired along one path."],
          ["What does the amortized O(1) cost of appending to a dynamic array rely on?", ["Growing the capacity by a constant factor", "Growing the capacity by a constant amount", "Keeping the array sorted", "Never copying any elements"], "Geometric growth makes the total copying cost proportional to n over n appends. Growing by a fixed amount would give O(n) per append on average.", "Compare doubling the capacity with adding ten slots each time."],
        ],
      },
      {
        concept: "Sorting and searching",
        note: {
          summary: "Comparison sorts cannot beat O(n log n) in the worst case. Merge sort guarantees it; quicksort is usually faster in practice but can degrade.",
          example: "Quicksort with the first element as pivot takes O(n²) on an already sorted list.",
          trick: "Merge sort splits blindly and merges cleverly. Quicksort splits cleverly and needs no merge.",
        },
        rows: [
          ["What must be true of a list before you can use binary search on it?", ["It must be sorted", "It must have no duplicates", "It must contain numbers only", "It must have an even length"], "Binary search discards half the list by comparing with the middle, which only works if the list is in order.", "Why can you safely ignore half the list?"],
          ["Which sorting algorithm always runs in O(n log n), even in the worst case?", ["Merge sort", "Quicksort", "Insertion sort", "Bubble sort"], "Merge sort always splits in half and merges in linear time. Quicksort can degrade to O(n²).", "One of these never depends on lucky input."],
          ["What does it mean for a sorting algorithm to be stable?", ["Equal elements keep their original order", "It never uses extra memory", "It has the same speed on all inputs", "It cannot raise an error"], "Stability matters when sorting by one field after another, such as by name and then by grade.", "Consider two students with the same grade."],
          ["Counting sort can beat O(n log n). Why does this not contradict the comparison-sort lower bound?", ["It does not sort by comparing elements", "It only works on sorted input", "It uses randomization", "The bound applies only to linked lists"], "The Ω(n log n) bound covers algorithms that learn order only through comparisons. Counting sort uses the key values as indexes.", "What kind of algorithm does the bound describe?"],
        ],
      },
      {
        concept: "Graphs",
        note: {
          summary: "A graph is a set of vertices joined by edges. BFS explores level by level, DFS goes deep first, and Dijkstra handles non-negative weights.",
          example: "To find the fewest train changes between two stations, run BFS where each edge is one line.",
          trick: "BFS uses a queue, DFS uses a stack.",
        },
        rows: [
          ["In a graph, what does an edge represent?", ["A connection between two vertices", "The value stored at a vertex", "The number of vertices", "The starting point of a search"], "Edges join pairs of vertices and may have a direction or a weight.", "Think of roads between cities."],
          ["Which traversal finds a path with the fewest edges in an unweighted graph?", ["Breadth-first search", "Depth-first search", "Topological sort", "Inorder traversal"], "BFS visits vertices in order of their distance from the start, so the first time it reaches a vertex is by a shortest path.", "Which search expands level by level?"],
          ["Dijkstra's algorithm can give wrong answers when a graph has what?", ["Negative edge weights", "Cycles", "More edges than vertices", "Undirected edges"], "Dijkstra finalizes the closest vertex at each step. A later negative edge could make that distance smaller.", "It assumes that a path never gets cheaper by getting longer."],
          ["A directed graph can be topologically sorted exactly when it is what?", ["Acyclic", "Connected", "Bipartite", "Complete"], "In a cycle every vertex must come before itself, so no order exists. Any directed acyclic graph has at least one topological order.", "Think of tasks with prerequisites."],
        ],
      },
    ],
  },
  {
    slug: "web-security",
    topic: "Internet and Cybersecurity",
    category: "Technology",
    blurb: "Networks, the web, cryptography and common attacks",
    keywords: ["cybersecurity", "security", "networking", "networks", "internet", "web", "cryptography", "hacking", "http"],
    concepts: [
      {
        concept: "Networking",
        note: {
          summary: "The internet moves data in packets. IP handles addressing between hosts, TCP adds reliable ordered delivery, and DNS turns names into addresses.",
          example: "Typing a site name triggers a DNS lookup, then a TCP connection, then the HTTP request.",
          trick: "DNS is the phone book, IP is the postal address, TCP is the registered post.",
        },
        rows: [
          ["What does DNS do?", ["Translates domain names into IP addresses", "Encrypts web traffic", "Assigns Wi-Fi passwords", "Blocks harmful websites"], "DNS resolves a name such as example.com to an address computers can route to.", "It works like a phone book."],
          ["Which protocol gives reliable, ordered delivery of data?", ["TCP", "UDP", "IP", "ICMP"], "TCP numbers its segments, acknowledges them and resends lost ones. UDP does none of that.", "One of these resends lost data."],
          ["How many usable host addresses does an IPv4 /26 subnet have?", ["62", "64", "30", "126"], "A /26 leaves 6 host bits: 2⁶ = 64 addresses, minus the network and broadcast addresses.", "Count the host bits, then subtract two."],
          ["What does TCP slow start do at the beginning of a connection?", ["Grows the congestion window exponentially from a small value", "Sends one packet per second", "Waits for the receiver to choose a speed", "Lowers the window after every acknowledgement"], "Despite the name, the window roughly doubles each round trip until a threshold or a loss is reached.", "It is slow only in its starting point."],
        ],
      },
      {
        concept: "Web fundamentals",
        note: {
          summary: "HTTP is a stateless request and response protocol. Status codes report the result, and cookies add state on top.",
          example: "A login response sets a session cookie; the browser sends it with every later request so the server recognizes you.",
          trick: "2xx fine, 3xx go elsewhere, 4xx you made a mistake, 5xx we made a mistake.",
        },
        rows: [
          ["What does the HTTP status code 404 mean?", ["The resource was not found", "The server crashed", "The request succeeded", "Access was granted"], "404 Not Found is a client error: the server is reachable but has nothing at that address.", "You have probably seen it on a broken link."],
          ["Which HTTP method is intended to retrieve data without changing it?", ["GET", "POST", "DELETE", "PATCH"], "GET is defined as safe: it should not change state on the server.", "What does the browser send when you type a URL?"],
          ["Which cookie attribute stops JavaScript from reading a cookie?", ["HttpOnly", "Secure", "SameSite", "Max-Age"], "HttpOnly hides the cookie from document.cookie, which limits session theft through script injection. Secure restricts it to HTTPS.", "The name says who may use it."],
          ["Which HTTP method is idempotent but not safe?", ["PUT", "GET", "POST", "HEAD"], "PUT changes state, so it is not safe, but repeating the same PUT leaves the same result. POST is neither.", "Repeating it has the same effect as doing it once, but it does change something."],
        ],
      },
      {
        concept: "Cryptography",
        note: {
          summary: "Symmetric encryption shares one key and is fast. Asymmetric encryption uses a public and private pair and solves key exchange. Hashes are one-way.",
          example: "HTTPS uses asymmetric cryptography to agree on a key, then switches to a symmetric cipher for the data.",
          trick: "Encryption is a locked box you can reopen. A hash is a blended smoothie.",
        },
        rows: [
          ["What does encryption do to data?", ["Makes it unreadable without the key", "Deletes it after use", "Makes it smaller", "Copies it to a backup"], "Encryption transforms data so that only someone with the right key can recover it.", "What does someone without the key see?"],
          ["How many keys does symmetric encryption use to encrypt and decrypt?", ["One shared key", "Two different keys", "Three keys", "No key"], "The same secret key does both jobs. Asymmetric encryption uses a public and private pair.", "Symmetric means the same on both sides."],
          ["Why is a random salt added to each password before hashing?", ["So identical passwords get different hashes", "So the hash can be reversed", "So hashing runs faster", "So the password gets shorter"], "Salts defeat precomputed tables and hide the fact that two users share a password.", "Think about two users who both chose 'password1'."],
          ["What property does ephemeral Diffie-Hellman key exchange give TLS?", ["Forward secrecy", "Perfect compression", "Anonymity of the client", "Protection from phishing"], "Each session uses a temporary key, so stealing the server's long-term key later does not reveal past traffic.", "What if the server's private key leaks next year?"],
        ],
      },
      {
        concept: "Threats and defence",
        note: {
          summary: "Most attacks exploit people or unchecked input. Defend with least privilege, input handling, patching and multi-factor authentication.",
          example: "A parameterized query sends the user's text as data, so ' OR 1=1 is searched for literally rather than run.",
          trick: "Never let data become code.",
        },
        rows: [
          ["What is phishing?", ["Tricking people into revealing sensitive information", "Guessing passwords by trying them all", "Overloading a server with traffic", "Copying data from a stolen disk"], "Phishing relies on deception, usually messages that pretend to come from a trusted sender.", "The target is the person, not the machine."],
          ["What is the best defence against SQL injection?", ["Parameterized queries", "Longer passwords", "A faster database", "Hiding error pages"], "Parameters keep user input separate from the SQL text, so input can never change the query's structure.", "Keep user input from becoming part of the command."],
          ["An attacker stores a script in a comment that runs in other visitors' browsers. What is this attack?", ["Cross-site scripting", "SQL injection", "Cross-site request forgery", "Man-in-the-middle attack"], "This is stored cross-site scripting: the site serves the attacker's script as if it were its own content.", "The code runs in the victim's browser, from a site they trust."],
          ["How does a CSRF attack succeed without reading the victim's cookies?", ["The browser attaches them to the forged request", "It guesses the session identifier", "It decrypts the TLS connection", "It installs software on the server"], "The victim's browser sends its cookies automatically, so the server sees a valid session. Tokens and SameSite cookies prevent this.", "Who actually sends the forged request?"],
        ],
      },
    ],
  },
];
