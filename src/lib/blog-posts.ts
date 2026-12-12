import podcast from "@/assets/viralclip-podcast-host.jpg";
import interview from "@/assets/viralclip-founder-interview.jpg";
import gaming from "@/assets/viralclip-gaming-creator.jpg";
import fitness from "@/assets/viralclip-fitness-coach.jpg";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  imageAlt: string;
  imagePosition: string;
  sections: { heading: string; paragraphs: string[] }[];
  checklist: string[];
  reference?: { label: string; url: string };
};

export const blogPublished = "2026-12-12";

export const blogPosts: [BlogPost, ...BlogPost[]] = [
  {
    slug: "long-video-to-youtube-shorts",
    title: "How to turn a long video into YouTube Shorts",
    description: "Find a strong moment in your footage, cut it for a vertical screen, and publish a Short that makes sense on its own.",
    category: "YouTube Shorts",
    tags: ["YouTube Shorts", "Long video to short clips", "Vertical video", "Video captions"],
    image: podcast,
    imageAlt: "Podcast host talking into a microphone",
    imagePosition: "50% 36%",
    sections: [
      {
        heading: "Choose a moment with a payoff",
        paragraphs: [
          "Watch for a self-contained answer, demonstration, or reaction. Start where the audience can understand the situation and end just after the point lands. For an interview about editing, a short clip that shows a before-and-after cut will usually tell a clearer story than an introduction to the full episode.",
          "Try a first cut around 30 seconds. Add a sentence of context if it clarifies the result. If the ending repeats the result, trim it and listen again.",
        ],
      },
      {
        heading: "Reframe and check the captions",
        paragraphs: [
          "In the local ViralClip workbench, upload your source file and choose a vertical shape, clip length, and caption style. Use the generated clips as starting points. Check that the speaker stays in frame, proper names are spelled correctly, and the captions leave space for the player controls.",
        ],
      },
      {
        heading: "Upload the exported file",
        paragraphs: [
          "Download the MP4 and upload it in YouTube Studio. YouTube accepts square or vertical Shorts up to three minutes. A 9:16 export is a practical choice for a phone-first edit. Give your Short a title that names the result, such as “How to cut a podcast intro in 30 seconds.”",
        ],
      },
    ],
    checklist: ["One idea with a clear ending", "Captions checked against the audio", "MP4 previewed on a phone"],
    reference: { label: "YouTube Help · Upload YouTube Shorts", url: "https://support.google.com/youtube/answer/12779649" },
  },
  {
    slug: "instagram-reels-export-checklist",
    title: "Instagram Reels editing and export checklist",
    description: "Frame a Reel for a phone, keep captions readable, pick a clear cover, and tailor the post copy for Instagram.",
    category: "Instagram Reels",
    tags: ["Instagram Reels", "Vertical video", "Video captions", "Reels captions"],
    image: fitness,
    imageAlt: "Fitness creator speaking on camera",
    imagePosition: "50% 32%",
    sections: [
      {
        heading: "Edit for the phone screen",
        paragraphs: [
          "Use a 9:16 canvas as an editing starting point and preview your output on a phone. For a tutorial, keep the hands, tool, or moving subject in view. A slightly wider crop can make the action easier to understand than a tight crop around the face.",
          "Put captions high enough that they don’t compete with buttons and the post description. Watch the clip once with sound, then once muted to see whether the story still reads.",
        ],
      },
      {
        heading: "Pick a cover viewers can read quickly",
        paragraphs: [
          "Choose a frame that shows the subject and the result. If you add a title, keep it short and centered. Preview it in the app before publishing because a cover can appear cropped differently across Instagram surfaces.",
        ],
      },
      {
        heading: "Write the caption around one idea",
        paragraphs: [
          "Start with what someone will learn or see. For example, “Try this two-step setup before filming your next workout Reel.” Add a few relevant topic hashtags such as #FitnessFilming or #VideoEditing when they describe the clip. Upload the downloaded MP4 in Instagram and check the preview before posting.",
        ],
      },
    ],
    checklist: ["Subject and action visible", "Cover text legible in the preview", "Topic and hashtags match the clip"],
  },
  {
    slug: "find-short-video-highlights",
    title: "How to find highlights worth clipping",
    description: "Use a simple review method to find shareable moments in podcasts, livestreams, and gaming videos.",
    category: "Highlight editing",
    tags: ["Viral clips", "Video highlights", "Gaming clips", "Podcast clips"],
    image: gaming,
    imageAlt: "Gaming creator at a streaming setup",
    imagePosition: "50% 38%",
    sections: [
      {
        heading: "Mark the moment and work backward",
        paragraphs: [
          "Start with the punchline, surprise, or visible outcome. Then look for the shortest piece of setup that makes it understandable. In a gaming clip, a close save can work as a complete story if viewers see the danger just before the escape. In a podcast, keep the question when the answer depends on it.",
        ],
      },
      {
        heading: "Compare several cuts from the same source",
        paragraphs: [
          "Make one cut with just enough context, then try a second opening that leads with a preview of the result. Watch both on a small screen. Pick the one that makes the point clear sooner and keeps reactions, captions, and action in view.",
        ],
      },
      {
        heading: "Use feedback for the next batch",
        paragraphs: [
          "Save the opening line, length, topic, and platform for each post. Compare clips about similar topics and look for where viewers drop off. If the pattern repeats, change one thing in the next cut, such as bringing the action forward or shortening the setup. Treat the results as feedback on your audience.",
        ],
      },
    ],
    checklist: ["Setup makes sense out of context", "Payoff stays in the cut", "One edit to test next time"],
  },
  {
    slug: "short-video-titles-keywords-and-tags",
    title: "How to write short-video titles, keywords, and tags",
    description: "Turn a clip’s main idea into a clear title, a useful description, and relevant YouTube tags or Instagram hashtags.",
    category: "Video SEO",
    tags: ["Video SEO", "YouTube tags", "Instagram hashtags", "Short video titles"],
    image: interview,
    imageAlt: "Creator recording an interview",
    imagePosition: "50% 34%",
    sections: [
      {
        heading: "Find the words your audience would use",
        paragraphs: [
          "Write down the question your clip answers. “How do I keep two podcast speakers in frame?” suggests a topic like “two-person podcast framing.” Use the natural phrase in the title or first sentence when it describes what the viewer will see.",
        ],
      },
      {
        heading: "Give each platform its own copy",
        paragraphs: [
          "For YouTube, try “How to frame two podcast speakers in a Short” and a description that names the setup and shows where to see the full episode. Use tags for relevant variants or commonly misspelled names. YouTube says the title, thumbnail, and description matter more for discovery than tags in most cases.",
          "For Instagram, try “Two speakers, one vertical frame. Here’s how we set it up.” Follow with a concrete detail and a few topic hashtags like #PodcastEditing and #VerticalVideo.",
        ],
      },
      {
        heading: "Check the draft against the actual clip",
        paragraphs: [
          "Open Post details in the ViralClip workbench to review the suggested copy. Verify names, numbers, and context before publishing. Reuse your main topic across posts when it fits, and write a fresh title for each clip’s specific payoff.",
        ],
      },
    ],
    checklist: ["Title makes one clear promise", "Description adds useful context", "Tags reflect the clip topic"],
    reference: { label: "YouTube Help · Add video tags", url: "https://support.google.com/youtube/answer/146402" },
  },
  {
    slug: "telugu-captions-for-shorts-and-reels",
    title: "How to edit Telugu captions for Shorts and Reels",
    description: "Review Telugu transcription, make subtitles readable on a phone, and check the rendered MP4 before posting.",
    category: "Captions",
    tags: ["Telugu captions", "Video captions", "YouTube Shorts", "Instagram Reels"],
    image: interview,
    imageAlt: "Speaker on camera during a recorded conversation",
    imagePosition: "50% 43%",
    sections: [
      {
        heading: "Start with the language in the recording",
        paragraphs: [
          "Choose Telugu in the workbench when the clip is mainly Telugu. For a Telugu-English conversation, listen closely where the speaker switches languages. Review the transcript for names, local expressions, numbers, and English terms that might be rendered phonetically.",
        ],
      },
      {
        heading: "Break captions where a phrase ends",
        paragraphs: [
          "Keep lines short and time them to speech. Use a font that renders Telugu characters and vowel signs clearly. Check the exported file for missing marks or boxes and give Telugu text enough room vertically. A clear caption style with consistent placement usually works well for longer phrases.",
        ],
      },
      {
        heading: "Check timing against the sound",
        paragraphs: [
          "Read the final subtitles on a phone without pausing. If they move too quickly, shorten a long caption where you can preserve its meaning. For a song clip, confirm any lyric text against the audio and use music and lyrics you have permission to share.",
        ],
      },
    ],
    checklist: ["Names and language switches checked", "Telugu glyphs render correctly", "Timing reviewed on the final MP4"],
  },
  {
    slug: "podcast-to-short-clips-workflow",
    title: "A repeatable workflow for podcast clips",
    description: "Turn one episode into a batch of focused clips, then review, label, and export each edit for Shorts or Reels.",
    category: "Highlight editing",
    tags: ["Podcast clips", "Long video to short clips", "Video highlights", "Vertical video"],
    image: podcast,
    imageAlt: "Podcast creator recording in a studio",
    imagePosition: "50% 42%",
    sections: [
      {
        heading: "Sort moments by what the audience gets",
        paragraphs: [
          "Pick clips with different jobs. One might teach a concrete technique, one might give a memorable answer, and one might preview the full episode. Write a sentence for each before editing. If two clips make the same point, start with the clearer recording.",
        ],
      },
      {
        heading: "Set a consistent frame and caption style",
        paragraphs: [
          "Use the same style across a batch so the series is easy to recognize. Preview clips with two speakers individually. If a vertical crop cuts off the person reacting, try a shape that shows more of the source. Keep the voice clear and use music only if it supports what is being said.",
        ],
      },
      {
        heading: "Review each file before scheduling",
        paragraphs: [
          "Save each export with the source episode and topic in the filename. Check the opening, ending, captions, and audio on a phone. Write separate post copy for Shorts and Reels so viewers get enough context in each app. Keep the original project handy for revisions.",
        ],
      },
    ],
    checklist: ["Each clip has a distinct topic", "Framing and captions checked", "Filename identifies the episode and topic"],
  },
];
