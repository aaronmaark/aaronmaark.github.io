// The first three positions also correspond to the portfolio contact strip.
// Each line matches a 4 x 4 sheet of lightweight previews, in reading order.
const filmRoll = {
  files: [
    '172.jpg', '153.jpg', '31.jpg', '129.jpg', '171.jpg', '105.JPG', '140.jpg', '124.jpg', '101.jpg', '112.jpg', '119.jpg', '122.jpg', '131.jpg', '138.jpg', '145.jpg', '150.jpg',
    '161.jpg', '169.jpg', '22.jpg', '8.jpg', '49.JPG', '57.jpg', '126.jpg', '45.JPG', '157.jpg', '4.jpg', '160.jpg', '132.jpg', '164.jpg', '41.JPG', '154.jpg', '149.jpg',
    '127.jpg', '52.JPG', '71.JPG', '17.jpg', '100.JPG', '35.jpg', '63.JPG', '162.jpg', '108.JPG', '98.JPG', '29.jpg', '148.jpg', '65.JPG', '67.JPG', '26.jpg', '136.jpg',
    '33.jpg', '121.jpg', '143.jpg', '77.JPG', '146.jpg', '89.JPG', '6.jpg', '20.jpg', '120.jpg', '55.JPG', '28.jpg', '94.JPG', '23.jpg', '32.jpg', '114.JPG', '5.jpg',
    '81.JPG', '142.jpg', '92.JPG', '104.JPG', '167.jpg', '56.JPG', '24.jpg', '48.JPG', '68.jpg', '18.jpg', '82.JPG', '76.JPG', '103.JPG', '46.jpg', '58.JPG', '1.jpg',
    '59.JPG', '83.JPG', '95.JPG', '139.jpg', '107.JPG', '60.JPG', '16.jpg', '97.JPG', '12.jpg', '37.jpg', '40.jpg', '78.JPG', '13.jpg', '106.JPG', '91.JPG', '79.jpg',
    '88.JPG', '125.jpg', '75.JPG', '116.jpg', '133.jpg', '27.jpg', '54.JPG', '152.jpg', '64.JPG', '166.jpg', '10.jpg', '109.JPG', '135.jpg', '74.JPG', '86.JPG', '128.jpg',
    '123.jpg', '163.jpg', '111.JPG', '11.jpg', '134.jpg', '73.JPG', '118.jpg', '72.JPG', '70.JPG', '151.jpg', '90.jpg', '84.JPG', '170.jpg', '87.JPG', '21.jpg', '14.jpg',
    '144.jpg', '137.jpg', '51.JPG', '165.jpg', '85.JPG', '115.jpg', '25.jpg', '15.jpg', '113.jpg', '66.JPG', '80.JPG', '38.jpg', '7.jpg', '110.JPG', '3.jpg', '43.JPG',
    '44.JPG', '42.JPG', '50.JPG', '168.jpg', '96.JPG', '156.jpg', '47.JPG', '147.jpg', '117.jpg', '158.jpg', '39.jpg', '141.jpg', '130.jpg', '62.JPG', '19.jpg', '9.jpg',
    '2.jpg', '69.JPG', '102.JPG', '30.jpg', '155.jpg', '53.JPG', '99.JPG', '36.jpg', '34.jpg', '159.jpg', '61.JPG', '93.JPG'
  ],
  portraits: [1, 6, 9, 41, 49, 70, 74, 76, 78, 80, 82, 90, 92, 96, 108, 121, 139, 141, 152, 156, 157, 162, 163, 164, 166],
  descriptions: [
    'Chairlift above a fairground',
    'Sunset behind the trees',
    'A street lit by headlights at night',
    'A kitten peeking through a blanket',
    'Ferris wheel at dusk',
    'Neon signs in the rain',
    'An empty tiled hallway',
    'Wind turbines against a cloudy sky',
    'Colored bulbs hanging overhead',
    'Orange shopping bag sign',
    'A sunny day outside a storefront',
    'Portrait by the water',
    'Friends at dinner in a wash of red light',
    'Friends at a party',
    'Sunlight through a row of windows',
    'A friend at a table',
    'Friends over dinner',
    'An evening with friends',
    'A bookcase in the afternoon',
    'Daylight in a glass atrium'
  ]
};

if (typeof module !== 'undefined' && module.exports) module.exports = filmRoll;
else window.filmRoll = filmRoll;
