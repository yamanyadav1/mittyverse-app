export interface LearningTopic {
  id: string;
  title: string;
  summary: string;
  sections: { title: string; text: string }[];
  source: { title: string; url: string };
}

/** Introductory reading available before a student's first class, including offline. */
export const LEARNING_TOPICS: LearningTopic[] = [
  {
    id: 'arduino',
    title: 'Arduino',
    summary: 'Boards, inputs and outputs',
    sections: [
      {
        title: 'What is Arduino?',
        text: 'Arduino is a platform for building programmable electronics. A microcontroller board runs a small program called a sketch. Sensors provide inputs, and components such as LEDs provide outputs.',
      },
      {
        title: 'How a sketch works',
        text: 'The setup function runs once when the board starts. The loop function repeats. A digital input reads a HIGH or LOW signal. An analog input measures a voltage within the board’s supported range.',
      },
      {
        title: 'Understand the board',
        text: 'Find the USB connector, power connections, ground and input/output pins. Pin capabilities and voltage limits depend on the board. Read its pinout before connecting components. Motors need a suitable driver and power supply.',
      },
      {
        title: 'Think it through',
        text: 'For a light-sensitive lamp, identify the light sensor as the input, a brightness threshold as the decision, and the lamp as the output. What should happen when the measured light moves repeatedly around the threshold?',
      },
    ],
    source: {
      title: 'Arduino documentation',
      url: 'https://docs.arduino.cc/learn/starting-guide/whats-arduino/',
    },
  },
  {
    id: 'drones',
    title: 'Drone Technology',
    summary: 'Flight controllers and motion',
    sections: [
      {
        title: 'The main parts',
        text: 'A multirotor drone combines a frame, motors, propellers, battery, electronic speed controllers and a flight controller. The flight controller reads sensors and adjusts motor output to control movement.',
      },
      {
        title: 'Ways a drone moves',
        text: 'Roll tilts the drone sideways, pitch tilts it forward or backward, and yaw turns its heading. Throttle controls overall motor output. Stable movement depends on feedback from sensors rather than motor speed alone.',
      },
      {
        title: 'Commands and feedback',
        text: 'A pilot or mission supplies a target. The controller compares that target with the measured state and makes corrections. Position-holding requires suitable positioning information. Available flight modes depend on the hardware and software.',
      },
      {
        title: 'Before practical work',
        text: 'Start by identifying components on a diagram or in a simulator. Hardware checks belong with your mentor, with propellers removed during bench testing. Flight requires an appropriate site, supervision and applicable local permissions.',
      },
    ],
    source: {
      title: 'PX4 basic concepts',
      url: 'https://docs.px4.io/main/en/getting_started/px4_basic_concepts',
    },
  },
  {
    id: 'ftc',
    title: 'FTC Robotics',
    summary: 'FIRST Tech Challenge fundamentals',
    sections: [
      {
        title: 'What is FTC?',
        text: 'FIRST Tech Challenge is a team robotics program. Teams develop a robot for a season’s game while learning mechanical design, programming, testing and collaboration.',
      },
      {
        title: 'Robot systems',
        text: 'A drivetrain moves the robot. Mechanisms interact with game objects. Sensors measure conditions, and software coordinates the hardware. A mechanism’s weight, reach and reliability affect the whole robot.',
      },
      {
        title: 'Autonomous and driver control',
        text: 'An autonomous routine follows programmed decisions and sensor feedback. Driver-controlled operation responds to gamepad commands. Both need repeatable testing and clear handling of unexpected situations.',
      },
      {
        title: 'Prepare as a team',
        text: 'Write down requirements, sketch competing ideas and record why you choose a design. Test one change at a time. Game objectives, permitted parts and inspection rules vary, so consult the current official season materials with your mentor.',
      },
    ],
    source: {
      title: 'FIRST Tech Challenge resources',
      url: 'https://ftc-resources.firstinspires.org/ftc',
    },
  },
  {
    id: 'robotics',
    title: 'Robotics',
    summary: 'Sensing, decisions and movement',
    sections: [
      {
        title: 'A robot’s control cycle',
        text: 'A robot senses its environment, makes a decision and acts. Sensors measure information, a controller processes it, and actuators produce movement or another physical effect.',
      },
      {
        title: 'Mechanics and control',
        text: 'A DC motor can drive wheels. A servo typically controls a position within its supported range. Gears trade speed for torque. An encoder helps measure rotation, which supports more repeatable movement.',
      },
      {
        title: 'Feedback matters',
        text: 'A timed movement assumes the robot behaves as expected. Feedback control measures the result and adjusts the action. Wheel slip, battery condition and surface changes can all affect motion.',
      },
      {
        title: 'Think it through',
        text: 'For a line-following robot, list the sensor readings that suggest left, right and centered positions. Decide what it should do if the line disappears. Plan that behavior before tuning speed.',
      },
    ],
    source: {
      title: 'FIRST robotics learning resources',
      url: 'https://ftc-resources.firstinspires.org/ftc',
    },
  },
  {
    id: 'electronics',
    title: 'Electronics',
    summary: 'Circuits, components and signals',
    sections: [
      {
        title: 'A complete circuit',
        text: 'Current needs a complete conducting path. A power source provides a potential difference. An open circuit interrupts the path, while a short circuit can allow excessive current.',
      },
      {
        title: 'Components to recognize',
        text: 'Resistors limit current. LEDs emit light and have polarity. Capacitors store electrical charge. A switch opens or closes a path. Sensors turn physical conditions into signals a controller can read.',
      },
      {
        title: 'Read before connecting',
        text: 'A schematic shows electrical connections rather than physical placement. Breadboard rows have internal connections that differ from the long supply rails. Always confirm the layout and component ratings before adding power.',
      },
      {
        title: 'Think it through',
        text: 'Draw a battery, switch, suitable resistor and LED in one loop. Mark the current path when the switch is closed. Ask your mentor to check the voltage, polarity and resistor choice before building.',
      },
    ],
    source: { title: 'Arduino electronics learning', url: 'https://docs.arduino.cc/learn/' },
  },
  {
    id: 'iot',
    title: 'IoT & Automation',
    summary: 'Connected sensors and devices',
    sections: [
      {
        title: 'What connects a device?',
        text: 'An Internet of Things system combines physical devices, communication and software. A device may measure temperature, send readings to a service and receive commands.',
      },
      {
        title: 'Follow the data',
        text: 'A sensor produces a reading. A controller packages it with context such as a timestamp. A network carries the message to a service that stores or displays it. An actuator can respond to a command.',
      },
      {
        title: 'Reliable automation',
        text: 'Choose a sampling interval that suits the problem. Decide what the device does when connectivity fails. Validate unusual readings before triggering actions, and keep device credentials private.',
      },
      {
        title: 'Think it through',
        text: 'Design a plant-monitoring system on paper. Identify the sensor, the network connection and the screen that displays its readings. Describe how the screen should indicate that a reading is old.',
      },
    ],
    source: { title: 'AWS introduction to IoT', url: 'https://aws.amazon.com/what-is/iot/' },
  },
  {
    id: 'coding',
    title: 'Coding',
    summary: 'Variables, conditions and loops',
    sections: [
      {
        title: 'Programs express instructions',
        text: 'A program describes steps a computer can execute. Variables name values, expressions calculate results, and functions group steps you want to reuse.',
      },
      {
        title: 'Control the flow',
        text: 'A condition chooses between actions. A loop repeats work. Lists hold collections of values. Read the program in execution order and track how values change.',
      },
      {
        title: 'Debug deliberately',
        text: 'A syntax error stops code from being understood. A logic error produces the wrong behavior. Use small inputs and inspect intermediate values to find where the result first differs from your expectation.',
      },
      {
        title: 'Think it through',
        text: 'Write the steps for finding the largest number in a list. Consider a one-item list, repeated numbers and an empty list. Decide the expected result for each before writing code.',
      },
    ],
    source: {
      title: 'Python introductory tutorial',
      url: 'https://docs.python.org/3/tutorial/introduction.html',
    },
  },
  {
    id: 'web-app',
    title: 'Web & App Development',
    summary: 'Interfaces, data and interaction',
    sections: [
      {
        title: 'The parts of a website',
        text: 'HTML describes content and structure. CSS controls presentation and layout. JavaScript adds behavior, such as responding to a button or checking form input.',
      },
      {
        title: 'From interface to server',
        text: 'A frontend presents information and collects actions. A backend checks requests and reads or updates stored data. An API defines how they communicate.',
      },
      {
        title: 'Build usable screens',
        text: 'Use clear labels, readable contrast and controls that work with touch and keyboard. A responsive layout adapts to available space. Forms need meaningful loading, success and error states.',
      },
      {
        title: 'Think it through',
        text: 'Sketch a project showcase with a title, description and image. List what the user should see while a project loads and what should happen if the request fails.',
      },
    ],
    source: {
      title: 'MDN website fundamentals',
      url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website',
    },
  },
  {
    id: 'ai-ml',
    title: 'AI & Machine Learning',
    summary: 'Data, models and predictions',
    sections: [
      {
        title: 'Learning from examples',
        text: 'Machine learning uses data to develop a model that makes predictions. In supervised learning, examples include target answers. Classification predicts a category, while regression predicts a numerical value.',
      },
      {
        title: 'Training and evaluation',
        text: 'Training adjusts a model using examples. Evaluation uses separate data to check how well it generalizes. Strong performance on training examples alone does not establish that a model works on new situations.',
      },
      {
        title: 'Data quality',
        text: 'Missing, inconsistent or unrepresentative data can produce misleading results. Consider who or what is represented in the data and what mistakes would matter. Keep personal information out of practice datasets.',
      },
      {
        title: 'Think it through',
        text: 'For a recyclable-item classifier, list the categories and examples you would collect. How would you test unfamiliar lighting or backgrounds? Include a way to handle uncertain predictions.',
      },
    ],
    source: {
      title: 'Google machine learning concepts',
      url: 'https://developers.google.com/machine-learning/crash-course',
    },
  },
  {
    id: 'cad-3d',
    title: 'CAD & 3D Printing',
    summary: 'From a design to a physical part',
    sections: [
      {
        title: 'Design digitally',
        text: 'Computer-aided design describes a part’s geometry. Sketches, dimensions and constraints help make its shape intentional and editable. Check units before exporting.',
      },
      {
        title: 'Prepare the print',
        text: 'A slicer converts a model into printer instructions. Layer height, orientation, infill and supports influence the print. Settings depend on the material, machine and intended use.',
      },
      {
        title: 'Fit and iteration',
        text: 'Two parts that meet in a model may need clearance to fit after printing. Inspect a small test piece before printing a full design. Record dimensions and what changed between versions.',
      },
      {
        title: 'Think it through',
        text: 'Sketch a phone stand. Mark the contact points, base width and cable opening. Consider balance and how print orientation might change strength. Operate heated equipment with your mentor’s guidance.',
      },
    ],
    source: {
      title: 'Prusa 3D printing basics',
      url: 'https://www.prusa3d.com/page/basics-of-3d-printing-with-josef-prusa_490/',
    },
  },
  {
    id: 'gaming',
    title: 'Game Development',
    summary: 'Scenes, rules and player feedback',
    sections: [
      {
        title: 'A game is a system',
        text: 'A game combines rules, player input, a changing state and feedback. Start with one mechanic, a goal and a clear way to tell whether the goal has been reached.',
      },
      {
        title: 'Objects and scenes',
        text: 'In Godot, nodes provide behavior and combine into scenes. Scenes can represent a player, an obstacle or a whole level. Signals let objects communicate about events.',
      },
      {
        title: 'Test the experience',
        text: 'Input changes the game state, and the screen reflects the result. Collision shapes describe physical interaction. Test restart behavior, scoring and controls before adding more art or levels.',
      },
      {
        title: 'Think it through',
        text: 'Design a game where a player collects three objects. Describe the start, playing, win and restart states. What happens if the player touches the last two objects at almost the same time?',
      },
    ],
    source: {
      title: 'Godot key concepts',
      url: 'https://docs.godotengine.org/en/stable/getting_started/introduction/key_concepts_overview.html',
    },
  },
  {
    id: 'ar-vr',
    title: 'AR / VR',
    summary: 'Digital experiences in 3D space',
    sections: [
      {
        title: 'AR and VR',
        text: 'Augmented reality places digital information alongside the physical environment. Virtual reality presents an immersive digital environment. Both need a consistent relationship between the viewer and the scene.',
      },
      {
        title: 'Space and tracking',
        text: 'Objects have position, orientation and scale. Tracking updates the viewer’s pose. Coordinate systems define how movements and locations are interpreted.',
      },
      {
        title: 'Interaction and comfort',
        text: 'An experience may use gaze, controllers, hands or touch. Put controls within comfortable reach and give clear feedback. Device capabilities and supported inputs differ.',
      },
      {
        title: 'Think it through',
        text: 'Sketch an AR exhibit label beside a model. Choose its location and size. Explain what should happen if tracking is lost or the user moves out of view.',
      },
    ],
    source: {
      title: 'MDN WebXR fundamentals',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API/Fundamentals',
    },
  },
  {
    id: 'cyber',
    title: 'Cybersecurity',
    summary: 'Accounts, privacy and safe computing',
    sections: [
      {
        title: 'What are you protecting?',
        text: 'Security starts by identifying important information and who should access it. Authentication establishes identity. Authorization controls what that identity can do.',
      },
      {
        title: 'Protect an account',
        text: 'Use a unique password for each account, preferably managed by a password manager. Enable multifactor authentication where available. Keep verification codes private and check requests that ask for credentials.',
      },
      {
        title: 'Design safer systems',
        text: 'Validate input on the server. Give users only the access their role needs. Install updates, protect backups and avoid putting secrets in shared code.',
      },
      {
        title: 'Think it through',
        text: 'For a school portal, decide who may view homework, change attendance and edit fees. Describe how to test these permissions using accounts and systems you have permission to test.',
      },
    ],
    source: {
      title: 'MDN web security',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Security',
    },
  },
  {
    id: 'design-thinking',
    title: 'Design Thinking',
    summary: 'Understand, prototype and improve',
    sections: [
      {
        title: 'Begin with people',
        text: 'Design thinking starts with understanding a person’s needs and context. Observations and interviews help reveal what makes a task difficult.',
      },
      {
        title: 'Frame the problem',
        text: 'Describe the person, their task and the obstacle. Generate several possible approaches before committing to one. A prototype makes an idea concrete enough to discuss and test.',
      },
      {
        title: 'Learn from testing',
        text: 'Give someone a task and watch how they use the prototype. Record what confused them and what helped. Revise the idea using evidence from the test.',
      },
      {
        title: 'Think it through',
        text: 'Choose a problem with carrying classroom supplies. Write a short problem statement, sketch three solutions and identify one assumption each prototype should test.',
      },
    ],
    source: {
      title: 'Interaction Design Foundation',
      url: 'https://ixdf.org/literature/topics/design-thinking',
    },
  },
  {
    id: 'microbit',
    title: 'micro:bit',
    summary: 'Buttons, sensors and simple programs',
    sections: [
      {
        title: 'A small programmable board',
        text: 'The BBC micro:bit is a device for learning coding and digital making. Its buttons and LED display let you explore input and output with a small program.',
      },
      {
        title: 'Events and loops',
        text: 'A button event can run a group of instructions. A loop repeats instructions. Sensor readings can become conditions that decide what the display shows.',
      },
      {
        title: 'Plan the behavior',
        text: 'Write down the input, decision and output before connecting extra hardware. Check the board version and the official connection guidance because features and limits vary.',
      },
      {
        title: 'Think it through',
        text: 'Plan a mood badge that changes its displayed symbol when a button is pressed. What should it display immediately after power-up, before anyone presses a button?',
      },
    ],
    source: {
      title: 'micro:bit getting started',
      url: 'https://microbit.org/get-started/getting-started/introduction/',
    },
  },
];

export const learningTopicById = (id: string) => LEARNING_TOPICS.find((topic) => topic.id === id);
