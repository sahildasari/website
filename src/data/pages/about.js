const aboutLanguageBadges = [
  '<html>',
  '>>> py',
  '{ style }',
  'C++',
  'console.log()',
  'public class',
  '.ino',
  'cad',
  'kicad',
]

export const aboutPageData = {
  title: 'about',
  description: 'a bit about me.',
  sections: [
    {
      title: 'hi',
      blocks: [
        {
          type: 'paragraph',
          text: "i'm sahil. i'm in high school and i mostly make pcbs, robots, and small games. pretty much all of it is on my github.",
        },
      ],
    },
    {
      title: 'robotics',
      blocks: [
        {
          type: 'paragraph',
          text: 'i started with vex iq. in my second year my team made it to worlds and won the innovate award there. we also got to work with teams from other countries, which was really cool.',
        },
        {
          type: 'paragraph',
          text: "now i do frc.",
        },
      ],
    },
    {
      title: 'hack club',
      blocks: [
        {
          type: 'paragraph',
          text: 'a lot of my projects were for hack club programs like hackpad, onekey, arcade, advent, and hackcraft. i learned how to make pcbs and games there, and i got better at finishing projects instead of leaving them halfway.',
        },
      ],
    },
    {
      title: 'speaking',
      blocks: [
        {
          type: 'paragraph',
          text: "i do fbla speaking events and the optimist oratorical contest. i got 1st at state and 4th at nationals in fbla.",
        },
      ],
    },
    {
      title: 'everything else',
      blocks: [
        {
          type: 'paragraph',
          text: "i play chess and percussion, and i like reading, writing, sketching, and photography. i also do science olympiad and usaco.",
        },
        { type: 'subheading', text: 'what i write in' },
        { type: 'badges', items: aboutLanguageBadges },
      ],
    },
  ],
}
