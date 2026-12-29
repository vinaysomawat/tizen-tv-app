function streetClip(title, seconds, duration) {
  return {
    title: title, source: 'SampleLib', duration: duration,
    url: 'https://samplelib.com/preview/mp4/sample-' + seconds + 's.mp4',
    thumbnail: 'thumbs/city' + seconds + '.jpg'
  };
}

const libraryVideos = [
  {
    title: 'Flower in Bloom', source: 'MDN', duration: '0:05',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    thumbnail: 'thumbs/flower.jpg'
  },
  streetClip('City Road', 5, '0:05'),
  streetClip('Buses by the Park', 10, '0:10')
];

// Curated picks in display order.
const topVideos = [
  streetClip('Passing Traffic', 15, '0:15'),
  {
    title: 'Neon Horizon', source: 'Offline', duration: '0:20',
    url: 'horizon.mp4', thumbnail: 'thumbs/sunset.jpg'
  },
  streetClip('City Walk', 30, '0:30')
];

const clips = libraryVideos.concat(topVideos);
