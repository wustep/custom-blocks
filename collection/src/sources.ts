// Choose matching column types here before deployment if a source uses a variant.
// Property names and connections are chosen in Notion's Data access panel.
export const sources = {
  posts: {
    name: "X Posts",
    properties: {
      name: { name: "Name", type: "title" },
      postId: { name: "Post ID", type: "rich_text" },
      impressions: { name: "Impressions", type: "number" },
      likes: { name: "Likes", type: "number" },
      reposts: { name: "Reposts", type: "number" },
      replies: { name: "Replies", type: "number" },
      bookmarks: { name: "Bookmarks", type: "number" },
    },
  },
  tracking: {
    name: "X View Tracking",
    properties: {
      post: { name: "Post", type: "relation", description: "Link to the post in X Posts." },
      views: {
        name: "Views",
        type: "number",
        description: "Cumulative impressions at this observation.",
      },
      time: { name: "Measured at", type: "date" }, // date or created_time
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
      time: { name: "Logged at", type: "created_time" }, // created_time or date
    },
  },
  predictions: {
    name: "Predictions",
    properties: {
      question: { name: "Prediction", type: "title" },
      chance: { name: "Probability", type: "number" },
      resolve: { name: "Resolve date", type: "date" },
      outcome: { name: "Outcome", type: "select" }, // select or status
    },
  },
  films: {
    name: "Films",
    properties: {
      name: { name: "Name", type: "title" },
      rating: { name: "Rating", type: "number" }, // number or select
    },
  },
} as const
