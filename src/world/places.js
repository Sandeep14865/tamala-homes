// Where things stand in the model, in metres: x east, z south. Kept apart from the builder so the page can know the
// places without loading the model. The letters and the plaza move south on a tall screen (city.js), where the name is longer.
const tall = typeof innerWidth !== 'undefined' && innerWidth / innerHeight < 0.92, more = tall ? 56 : 0;
export const AT = { letters: [0, 360 + more], plaza: [16, 360 + more], arundelpet: [58, 34], station: [-74, -52], hospital: [196, 132], brodipet: [-214, 24], amaravati: [66, -330], nh16: [372, -150], ring: [-318, -452], gorantla: [-40, -668], lake: [-318, -262] };
