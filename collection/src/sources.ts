export const sources = {
  posts: {
    name: "X Posts",
    properties: {
      name: { name: "Name", type: "title" },
      postId: { name: "Post ID", type: "rich_text" },
      posted: { name: "Posted", type: "date" },
      impressions: { name: "Impressions", type: "number" },
      likes: { name: "Likes", type: "number" },
      reposts: { name: "Reposts", type: "number" },
      replies: { name: "Replies", type: "number" },
      quotes: { name: "Quotes", type: "number" },
      bookmarks: { name: "Bookmarks", type: "number" },
    },
  },
  tracking: {
    name: "X View Tracking",
    properties: {
      post: { name: "X Post", type: "relation", description: "Link to the post in X Posts." },
      hours: { name: "Hours since posting", type: "number" },
      views: {
        name: "Views",
        type: "number",
        description: "Cumulative impressions at this observation.",
      },
      time: { name: "Recorded at", type: "date" },
    },
  },
  words: {
    name: "New Words",
    properties: {
      word: { name: "Word", type: "title" },
      meaning: { name: "Definition", type: "rich_text" },
      example: { name: "Examples", type: "rich_text" },
      pronunciation: { name: "Pronunciation", type: "rich_text" },
      part: { name: "Part of speech", type: "select" },
    },
  },
  reviews: {
    name: "Word Reviews",
    description:
      "A separate, private schedule for one learner. Use an empty source for a new deck.",
    properties: {
      card: { name: "Card", type: "title", description: "The block stores a word reference here." },
      due: { name: "Due", type: "date" },
      interval: { name: "Interval", type: "number", description: "Days until the next review." },
    },
  },
  log: {
    name: "Agent Log",
    properties: {
      action: { name: "Action", type: "title" },
      agent: { name: "Agent", type: "select" },
      time: { name: "Created Time", type: "created_time" },
    },
  },
  predictions: {
    name: "Predictions",
    properties: {
      question: { name: "Name", type: "title" },
      chance: { name: "P", type: "number" },
      resolve: { name: "Date", type: "date" },
      outcome: { name: "Status", type: "status" },
      archived: { name: "Archived", type: "checkbox" },
    },
  },
  films: {
    name: "Films",
    properties: {
      name: { name: "Title", type: "title" },
      rating: { name: "Rating", type: "select" },
      status: { name: "Status", type: "select" },
      minutes: { name: "Runtime minutes", type: "number" },
    },
  },
  experiments: {
    name: "Ideas & Experiments",
    properties: {
      idea: { name: "Idea", type: "title" },
      status: { name: "Status", type: "select" },
      family: { name: "Technique family", type: "select" },
      dataset: { name: "Dataset", type: "select" },
      bytes: { name: "Result bytes", type: "number" },
      created: { name: "Created", type: "created_time" },
      commit: { name: "Commit", type: "rich_text" },
      notes: { name: "Notes", type: "rich_text" },
    },
  },
  tools: {
    name: "Coding IDEs & orchestrators",
    properties: {
      name: { name: "Name", type: "title" },
      category: { name: "Category", type: "select" },
      harnesses: { name: "Harnesses", type: "multi_select" },
      models: { name: "Models", type: "multi_select" },
      location: { name: "Local vs cloud", type: "select" },
      pricing: { name: "Pricing", type: "select" },
      open: { name: "Open source", type: "select" },
      tried: { name: "Tried", type: "checkbox" },
      status: { name: "Status", type: "select" },
    },
  },
  actions: {
    name: "Actions",
    properties: {
      action: { name: "Action", type: "title" },
      description: { name: "Description", type: "rich_text" },
      status: { name: "Status", type: "status" },
      tags: { name: "Tags", type: "multi_select" },
    },
  },
  memories: {
    name: "Memories",
    properties: {
      name: { name: "Name", type: "title" },
      agent: { name: "Agent", type: "select" },
      role: { name: "Role", type: "rich_text" },
      status: { name: "Status", type: "select" },
      vendor: { name: "Vendor", type: "select" },
      synced: { name: "Last synced", type: "date" },
    },
  },
  runs: {
    name: "Film sync runs",
    properties: {
      run: { name: "Run ID", type: "title" },
      started: { name: "Started", type: "date" },
      added: { name: "Added", type: "number" },
      updated: { name: "Updated", type: "number" },
      errors: { name: "Errors", type: "number" },
      notes: { name: "Notes", type: "rich_text" },
    },
  },
} as const
