export interface ShowcaseProject {
  title: string;
  url: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
}

export const showcaseProjects: ShowcaseProject[] = [
  {
    title: "Community Studios",
    url: "https://www.communitystudios.xyz/",
    image: "/img/showcase/community-studios.png",
    imageAlt:
      "Community Studios’ CEEJAY dashboard showing Discord server growth",
    imagePosition: "right center",
  },
  {
    title: "OpenPanel",
    url: "https://openpanel.dev/",
    image: "/img/showcase/openpanel.png",
    imageAlt: "OpenPanel analytics dashboard",
  },
  {
    title: "Chánh Đại",
    url: "https://chanhdai.com",
    image:
      "https://github.com/user-attachments/assets/b4fdc21a-2b8f-465b-9eb4-11f03f3a9fd0",
    imageAlt: "Chánh Đại portfolio",
  },
  {
    title: "Intellipickz",
    url: "https://intellipickz.com/",
    image:
      "https://github.com/user-attachments/assets/3081b652-52c0-45fe-8dad-4a1b06ca08e5",
    imageAlt: "Intellipickz sports analytics platform",
  },
  {
    title: "Cyberwiz",
    url: "https://www.cyberwiz.ai/",
    image:
      "https://github.com/user-attachments/assets/d704e860-f7b5-428d-b950-9991d95b9dc3",
    imageAlt: "Cyberwiz GRC platform website",
  },
  {
    title: "Strava Widget",
    url: "https://strava-widget.com/",
    image:
      "https://github.com/user-attachments/assets/c04c9d4b-4339-4504-8a3d-9ffd9df5821a",
    imageAlt: "Strava Widget activity charts",
  },
  {
    title: "Better-T-Stack",
    url: "https://www.better-t-stack.dev/",
    image:
      "https://github.com/user-attachments/assets/1139c9a5-75c5-44f9-acb0-12aeb883d76c",
    imageAlt: "Better-T-Stack starter website",
  },
  {
    title: "BuzzyPod",
    url: "https://buzzypod.com",
    image: "/img/showcase/buzzypod.png",
    imageAlt: "BuzzyPod podcast stats episode detail",
  },
  {
    title: "Cal.com",
    url: "https://cal.com",
    image: "/img/showcase/calcom.png",
    imageAlt: "Cal.com booking insights dashboard",
  },
];
