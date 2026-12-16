export type RegionalStation = { name: string; district: string; latitude: number; longitude: number; kind: 'coastal' | 'inland' }
export type IndianRegion = { code: string; name: string; coast: string; nodes: RegionalStation[] }

export const COASTAL_STATES: IndianRegion[] = [
  { code: 'GJ', name: 'Gujarat', coast: 'Arabian Sea', nodes: [{ name: 'Porbandar', district: 'Porbandar', latitude: 21.6417, longitude: 69.6293, kind: 'coastal' }, { name: 'Veraval', district: 'Gir Somnath', latitude: 20.9159, longitude: 70.3629, kind: 'coastal' }] },
  { code: 'MH', name: 'Maharashtra', coast: 'Arabian Sea', nodes: [{ name: 'Mumbai', district: 'Mumbai City', latitude: 19.076, longitude: 72.8777, kind: 'coastal' }, { name: 'Ratnagiri', district: 'Ratnagiri', latitude: 16.9902, longitude: 73.312, kind: 'coastal' }] },
  { code: 'GA', name: 'Goa', coast: 'Arabian Sea', nodes: [{ name: 'Panaji', district: 'North Goa', latitude: 15.4909, longitude: 73.8278, kind: 'coastal' }, { name: 'Vasco da Gama', district: 'South Goa', latitude: 15.386, longitude: 73.844, kind: 'coastal' }] },
  { code: 'KA', name: 'Karnataka', coast: 'Arabian Sea', nodes: [{ name: 'Karwar', district: 'Uttara Kannada', latitude: 14.812, longitude: 74.124, kind: 'coastal' }, { name: 'Udupi', district: 'Udupi', latitude: 13.34, longitude: 74.742, kind: 'coastal' }, { name: 'Mangaluru', district: 'Dakshina Kannada', latitude: 12.9141, longitude: 74.856, kind: 'coastal' }, { name: 'Mysuru', district: 'Mysuru', latitude: 12.2958, longitude: 76.6394, kind: 'inland' }] },
  { code: 'KL', name: 'Kerala', coast: 'Arabian Sea', nodes: [{ name: 'Kozhikode', district: 'Kozhikode', latitude: 11.2588, longitude: 75.7804, kind: 'coastal' }, { name: 'Kochi', district: 'Ernakulam', latitude: 9.9312, longitude: 76.2673, kind: 'coastal' }, { name: 'Thiruvananthapuram', district: 'Thiruvananthapuram', latitude: 8.5241, longitude: 76.9366, kind: 'coastal' }] },
  { code: 'TN', name: 'Tamil Nadu', coast: 'Bay of Bengal / Indian Ocean', nodes: [{ name: 'Chennai', district: 'Chennai', latitude: 13.0827, longitude: 80.2707, kind: 'coastal' }, { name: 'Nagapattinam', district: 'Nagapattinam', latitude: 10.7672, longitude: 79.8449, kind: 'coastal' }, { name: 'Rameswaram', district: 'Ramanathapuram', latitude: 9.2881, longitude: 79.3129, kind: 'coastal' }] },
  { code: 'AP', name: 'Andhra Pradesh', coast: 'Bay of Bengal', nodes: [{ name: 'Visakhapatnam', district: 'Visakhapatnam', latitude: 17.6868, longitude: 83.2185, kind: 'coastal' }, { name: 'Kakinada', district: 'Kakinada', latitude: 16.9891, longitude: 82.2475, kind: 'coastal' }, { name: 'Nellore', district: 'SPSR Nellore', latitude: 14.4426, longitude: 79.9865, kind: 'coastal' }] },
  { code: 'OD', name: 'Odisha', coast: 'Bay of Bengal', nodes: [{ name: 'Puri', district: 'Puri', latitude: 19.8135, longitude: 85.8312, kind: 'coastal' }, { name: 'Paradip', district: 'Jagatsinghpur', latitude: 20.3167, longitude: 86.6167, kind: 'coastal' }] },
  { code: 'WB', name: 'West Bengal', coast: 'Bay of Bengal', nodes: [{ name: 'Digha', district: 'Purba Medinipur', latitude: 21.6266, longitude: 87.5074, kind: 'coastal' }, { name: 'Kolkata', district: 'Kolkata', latitude: 22.5726, longitude: 88.3639, kind: 'coastal' }] },
  { code: 'AN', name: 'Andaman & Nicobar Islands', coast: 'Bay of Bengal', nodes: [{ name: 'Port Blair', district: 'South Andaman', latitude: 11.6234, longitude: 92.7265, kind: 'coastal' }] },
  { code: 'LD', name: 'Lakshadweep', coast: 'Arabian Sea', nodes: [{ name: 'Kavaratti', district: 'Lakshadweep', latitude: 10.5667, longitude: 72.6417, kind: 'coastal' }] },
  { code: 'PY', name: 'Puducherry', coast: 'Bay of Bengal', nodes: [{ name: 'Puducherry', district: 'Puducherry', latitude: 11.9416, longitude: 79.8083, kind: 'coastal' }] },
  { code: 'DN', name: 'Dadra & Nagar Haveli and Daman & Diu', coast: 'Arabian Sea and inland', nodes: [{ name: 'Daman', district: 'Daman', latitude: 20.3974, longitude: 72.8328, kind: 'coastal' }, { name: 'Silvassa', district: 'Dadra & Nagar Haveli', latitude: 20.2766, longitude: 73.0083, kind: 'inland' }] },
]

const INLAND_REGIONS: IndianRegion[] = [
  { code: 'AR', name: 'Arunachal Pradesh', coast: 'Inland', nodes: [{ name: 'Itanagar', district: 'Papum Pare', latitude: 27.0844, longitude: 93.6053, kind: 'inland' }] },
  { code: 'AS', name: 'Assam', coast: 'Inland', nodes: [{ name: 'Guwahati', district: 'Kamrup Metropolitan', latitude: 26.1445, longitude: 91.7362, kind: 'inland' }] },
  { code: 'BR', name: 'Bihar', coast: 'Inland', nodes: [{ name: 'Patna', district: 'Patna', latitude: 25.5941, longitude: 85.1376, kind: 'inland' }] },
  { code: 'CH', name: 'Chandigarh', coast: 'Inland', nodes: [{ name: 'Chandigarh', district: 'Chandigarh', latitude: 30.7333, longitude: 76.7794, kind: 'inland' }] },
  { code: 'CT', name: 'Chhattisgarh', coast: 'Inland', nodes: [{ name: 'Raipur', district: 'Raipur', latitude: 21.2514, longitude: 81.6296, kind: 'inland' }] },
  { code: 'DL', name: 'Delhi', coast: 'Inland', nodes: [{ name: 'New Delhi', district: 'New Delhi', latitude: 28.6139, longitude: 77.209, kind: 'inland' }] },
  { code: 'HR', name: 'Haryana', coast: 'Inland', nodes: [{ name: 'Hisar', district: 'Hisar', latitude: 29.1492, longitude: 75.7217, kind: 'inland' }] },
  { code: 'HP', name: 'Himachal Pradesh', coast: 'Inland', nodes: [{ name: 'Shimla', district: 'Shimla', latitude: 31.1048, longitude: 77.1734, kind: 'inland' }] },
  { code: 'JH', name: 'Jharkhand', coast: 'Inland', nodes: [{ name: 'Ranchi', district: 'Ranchi', latitude: 23.3441, longitude: 85.3096, kind: 'inland' }] },
  { code: 'JK', name: 'Jammu & Kashmir', coast: 'Inland', nodes: [{ name: 'Srinagar', district: 'Srinagar', latitude: 34.0837, longitude: 74.7973, kind: 'inland' }] },
  { code: 'LA', name: 'Ladakh', coast: 'Inland', nodes: [{ name: 'Leh', district: 'Leh', latitude: 34.1526, longitude: 77.5771, kind: 'inland' }] },
  { code: 'MP', name: 'Madhya Pradesh', coast: 'Inland', nodes: [{ name: 'Bhopal', district: 'Bhopal', latitude: 23.2599, longitude: 77.4126, kind: 'inland' }] },
  { code: 'MN', name: 'Manipur', coast: 'Inland', nodes: [{ name: 'Imphal', district: 'Imphal West', latitude: 24.817, longitude: 93.9368, kind: 'inland' }] },
  { code: 'ML', name: 'Meghalaya', coast: 'Inland', nodes: [{ name: 'Shillong', district: 'East Khasi Hills', latitude: 25.5788, longitude: 91.8933, kind: 'inland' }] },
  { code: 'MZ', name: 'Mizoram', coast: 'Inland', nodes: [{ name: 'Aizawl', district: 'Aizawl', latitude: 23.7271, longitude: 92.7176, kind: 'inland' }] },
  { code: 'NL', name: 'Nagaland', coast: 'Inland', nodes: [{ name: 'Kohima', district: 'Kohima', latitude: 25.6751, longitude: 94.1086, kind: 'inland' }] },
  { code: 'PB', name: 'Punjab', coast: 'Inland', nodes: [{ name: 'Ludhiana', district: 'Ludhiana', latitude: 30.901, longitude: 75.8573, kind: 'inland' }] },
  { code: 'RJ', name: 'Rajasthan', coast: 'Inland', nodes: [{ name: 'Jaipur', district: 'Jaipur', latitude: 26.9124, longitude: 75.7873, kind: 'inland' }] },
  { code: 'SK', name: 'Sikkim', coast: 'Inland', nodes: [{ name: 'Gangtok', district: 'Gangtok', latitude: 27.3389, longitude: 88.6065, kind: 'inland' }] },
  { code: 'TG', name: 'Telangana', coast: 'Inland', nodes: [{ name: 'Hyderabad', district: 'Hyderabad', latitude: 17.385, longitude: 78.4867, kind: 'inland' }] },
  { code: 'TR', name: 'Tripura', coast: 'Inland', nodes: [{ name: 'Agartala', district: 'West Tripura', latitude: 23.8315, longitude: 91.2868, kind: 'inland' }] },
  { code: 'UP', name: 'Uttar Pradesh', coast: 'Inland', nodes: [{ name: 'Lucknow', district: 'Lucknow', latitude: 26.8467, longitude: 80.9462, kind: 'inland' }] },
  { code: 'UT', name: 'Uttarakhand', coast: 'Inland', nodes: [{ name: 'Dehradun', district: 'Dehradun', latitude: 30.3165, longitude: 78.0322, kind: 'inland' }] },
]

const ADDITIONAL_WEATHER_POINTS: Record<string, RegionalStation[]> = {
  AN: [
    { name: 'Diglipur', district: 'North and Middle Andaman', latitude: 13.2516, longitude: 92.9986, kind: 'coastal' },
    { name: 'Car Nicobar', district: 'Nicobar', latitude: 9.1526, longitude: 92.8196, kind: 'coastal' },
  ],
  AP: [
    { name: 'Srikakulam', district: 'Srikakulam', latitude: 18.2949, longitude: 83.8938, kind: 'coastal' },
    { name: 'Vijayawada', district: 'NTR', latitude: 16.5062, longitude: 80.648, kind: 'inland' },
    { name: 'Tirupati', district: 'Tirupati', latitude: 13.6288, longitude: 79.4192, kind: 'inland' },
  ],
  AR: [
    { name: 'Tawang', district: 'Tawang', latitude: 27.586, longitude: 91.8594, kind: 'inland' },
    { name: 'Pasighat', district: 'East Siang', latitude: 28.0668, longitude: 95.3267, kind: 'inland' },
  ],
  AS: [
    { name: 'Dibrugarh', district: 'Dibrugarh', latitude: 27.4728, longitude: 94.912, kind: 'inland' },
    { name: 'Silchar', district: 'Cachar', latitude: 24.8333, longitude: 92.7789, kind: 'inland' },
    { name: 'Jorhat', district: 'Jorhat', latitude: 26.7465, longitude: 94.2026, kind: 'inland' },
  ],
  BR: [
    { name: 'Gaya', district: 'Gaya', latitude: 24.7914, longitude: 85.0002, kind: 'inland' },
    { name: 'Muzaffarpur', district: 'Muzaffarpur', latitude: 26.1209, longitude: 85.3647, kind: 'inland' },
    { name: 'Bhagalpur', district: 'Bhagalpur', latitude: 25.2425, longitude: 86.9842, kind: 'inland' },
  ],
  CH: [
    { name: 'Manimajra', district: 'Chandigarh', latitude: 30.712, longitude: 76.839, kind: 'inland' },
    { name: 'Dhanas', district: 'Chandigarh', latitude: 30.752, longitude: 76.735, kind: 'inland' },
  ],
  CT: [
    { name: 'Bilaspur', district: 'Bilaspur', latitude: 22.0797, longitude: 82.1409, kind: 'inland' },
    { name: 'Jagdalpur', district: 'Bastar', latitude: 19.0748, longitude: 82.008, kind: 'inland' },
    { name: 'Ambikapur', district: 'Surguja', latitude: 23.1355, longitude: 83.1818, kind: 'inland' },
  ],
  DN: [
    { name: 'Diu', district: 'Diu', latitude: 20.7144, longitude: 70.9874, kind: 'coastal' },
  ],
  DL: [
    { name: 'Rohini', district: 'North West Delhi', latitude: 28.7495, longitude: 77.0565, kind: 'inland' },
    { name: 'Dwarka', district: 'South West Delhi', latitude: 28.5921, longitude: 77.046, kind: 'inland' },
    { name: 'Shahdara', district: 'Shahdara', latitude: 28.6733, longitude: 77.289, kind: 'inland' },
  ],
  GA: [
    { name: 'Mapusa', district: 'North Goa', latitude: 15.5915, longitude: 73.8089, kind: 'coastal' },
    { name: 'Margao', district: 'South Goa', latitude: 15.2832, longitude: 73.9862, kind: 'coastal' },
  ],
  GJ: [
    { name: 'Ahmedabad', district: 'Ahmedabad', latitude: 23.0225, longitude: 72.5714, kind: 'inland' },
    { name: 'Rajkot', district: 'Rajkot', latitude: 22.3039, longitude: 70.8022, kind: 'inland' },
    { name: 'Surat', district: 'Surat', latitude: 21.1702, longitude: 72.8311, kind: 'coastal' },
  ],
  HR: [
    { name: 'Gurugram', district: 'Gurugram', latitude: 28.4595, longitude: 77.0266, kind: 'inland' },
    { name: 'Ambala', district: 'Ambala', latitude: 30.3782, longitude: 76.7767, kind: 'inland' },
    { name: 'Rohtak', district: 'Rohtak', latitude: 28.8955, longitude: 76.6066, kind: 'inland' },
  ],
  HP: [
    { name: 'Dharamshala', district: 'Kangra', latitude: 32.219, longitude: 76.3234, kind: 'inland' },
    { name: 'Manali', district: 'Kullu', latitude: 32.2396, longitude: 77.1887, kind: 'inland' },
    { name: 'Una', district: 'Una', latitude: 31.4685, longitude: 76.2708, kind: 'inland' },
  ],
  JH: [
    { name: 'Jamshedpur', district: 'East Singhbhum', latitude: 22.8046, longitude: 86.2029, kind: 'inland' },
    { name: 'Dhanbad', district: 'Dhanbad', latitude: 23.7957, longitude: 86.4304, kind: 'inland' },
    { name: 'Deoghar', district: 'Deoghar', latitude: 24.4852, longitude: 86.6948, kind: 'inland' },
  ],
  JK: [
    { name: 'Jammu', district: 'Jammu', latitude: 32.7266, longitude: 74.857, kind: 'inland' },
    { name: 'Baramulla', district: 'Baramulla', latitude: 34.198, longitude: 74.3636, kind: 'inland' },
    { name: 'Anantnag', district: 'Anantnag', latitude: 33.7311, longitude: 75.1487, kind: 'inland' },
  ],
  KA: [
    { name: 'Bengaluru', district: 'Bengaluru Urban', latitude: 12.9716, longitude: 77.5946, kind: 'inland' },
    { name: 'Belagavi', district: 'Belagavi', latitude: 15.8497, longitude: 74.4977, kind: 'inland' },
    { name: 'Kalaburagi', district: 'Kalaburagi', latitude: 17.3297, longitude: 76.8343, kind: 'inland' },
  ],
  KL: [
    { name: 'Thrissur', district: 'Thrissur', latitude: 10.5276, longitude: 76.2144, kind: 'inland' },
    { name: 'Palakkad', district: 'Palakkad', latitude: 10.7867, longitude: 76.6548, kind: 'inland' },
    { name: 'Kollam', district: 'Kollam', latitude: 8.8932, longitude: 76.6141, kind: 'coastal' },
  ],
  LA: [
    { name: 'Kargil', district: 'Kargil', latitude: 34.5539, longitude: 76.1349, kind: 'inland' },
    { name: 'Nubra Valley', district: 'Leh', latitude: 34.6953, longitude: 77.565, kind: 'inland' },
  ],
  LD: [
    { name: 'Agatti', district: 'Lakshadweep', latitude: 10.856, longitude: 72.194, kind: 'coastal' },
    { name: 'Minicoy', district: 'Lakshadweep', latitude: 8.2937, longitude: 73.0489, kind: 'coastal' },
  ],
  MP: [
    { name: 'Indore', district: 'Indore', latitude: 22.7196, longitude: 75.8577, kind: 'inland' },
    { name: 'Gwalior', district: 'Gwalior', latitude: 26.2183, longitude: 78.1828, kind: 'inland' },
    { name: 'Jabalpur', district: 'Jabalpur', latitude: 23.1815, longitude: 79.9864, kind: 'inland' },
  ],
  MH: [
    { name: 'Pune', district: 'Pune', latitude: 18.5204, longitude: 73.8567, kind: 'inland' },
    { name: 'Nagpur', district: 'Nagpur', latitude: 21.1458, longitude: 79.0882, kind: 'inland' },
    { name: 'Nashik', district: 'Nashik', latitude: 19.9975, longitude: 73.7898, kind: 'inland' },
  ],
  MN: [
    { name: 'Thoubal', district: 'Thoubal', latitude: 24.638, longitude: 93.999, kind: 'inland' },
    { name: 'Churachandpur', district: 'Churachandpur', latitude: 24.3333, longitude: 93.6833, kind: 'inland' },
  ],
  ML: [
    { name: 'Tura', district: 'West Garo Hills', latitude: 25.5142, longitude: 90.2024, kind: 'inland' },
    { name: 'Jowai', district: 'West Jaintia Hills', latitude: 25.45, longitude: 92.2, kind: 'inland' },
  ],
  MZ: [
    { name: 'Lunglei', district: 'Lunglei', latitude: 22.8873, longitude: 92.7342, kind: 'inland' },
    { name: 'Champhai', district: 'Champhai', latitude: 23.4567, longitude: 93.3281, kind: 'inland' },
  ],
  NL: [
    { name: 'Dimapur', district: 'Dimapur', latitude: 25.9045, longitude: 93.7266, kind: 'inland' },
    { name: 'Mokokchung', district: 'Mokokchung', latitude: 26.322, longitude: 94.5167, kind: 'inland' },
  ],
  OD: [
    { name: 'Bhubaneswar', district: 'Khordha', latitude: 20.2961, longitude: 85.8245, kind: 'inland' },
    { name: 'Balasore', district: 'Balasore', latitude: 21.4942, longitude: 86.9317, kind: 'coastal' },
    { name: 'Sambalpur', district: 'Sambalpur', latitude: 21.4669, longitude: 83.9812, kind: 'inland' },
  ],
  PB: [
    { name: 'Amritsar', district: 'Amritsar', latitude: 31.634, longitude: 74.8723, kind: 'inland' },
    { name: 'Bathinda', district: 'Bathinda', latitude: 30.211, longitude: 74.9455, kind: 'inland' },
    { name: 'Patiala', district: 'Patiala', latitude: 30.3398, longitude: 76.3869, kind: 'inland' },
  ],
  PY: [
    { name: 'Karaikal', district: 'Karaikal', latitude: 10.9254, longitude: 79.838, kind: 'coastal' },
    { name: 'Mahe', district: 'Mahe', latitude: 11.7015, longitude: 75.5347, kind: 'coastal' },
    { name: 'Yanam', district: 'Yanam', latitude: 16.7333, longitude: 82.2167, kind: 'coastal' },
  ],
  RJ: [
    { name: 'Jodhpur', district: 'Jodhpur', latitude: 26.2389, longitude: 73.0243, kind: 'inland' },
    { name: 'Udaipur', district: 'Udaipur', latitude: 24.5854, longitude: 73.7125, kind: 'inland' },
    { name: 'Kota', district: 'Kota', latitude: 25.2138, longitude: 75.8648, kind: 'inland' },
  ],
  SK: [
    { name: 'Namchi', district: 'Namchi', latitude: 27.1667, longitude: 88.3667, kind: 'inland' },
    { name: 'Mangan', district: 'Mangan', latitude: 27.5091, longitude: 88.5221, kind: 'inland' },
  ],
  TG: [
    { name: 'Warangal', district: 'Warangal', latitude: 17.9689, longitude: 79.5941, kind: 'inland' },
    { name: 'Nizamabad', district: 'Nizamabad', latitude: 18.6725, longitude: 78.0941, kind: 'inland' },
    { name: 'Khammam', district: 'Khammam', latitude: 17.2473, longitude: 80.1514, kind: 'inland' },
  ],
  TN: [
    { name: 'Coimbatore', district: 'Coimbatore', latitude: 11.0168, longitude: 76.9558, kind: 'inland' },
    { name: 'Madurai', district: 'Madurai', latitude: 9.9252, longitude: 78.1198, kind: 'inland' },
    { name: 'Tiruchirappalli', district: 'Tiruchirappalli', latitude: 10.7905, longitude: 78.7047, kind: 'inland' },
  ],
  TR: [
    { name: 'Udaipur', district: 'Gomati', latitude: 23.5333, longitude: 91.4833, kind: 'inland' },
    { name: 'Dharmanagar', district: 'North Tripura', latitude: 24.3667, longitude: 92.1667, kind: 'inland' },
  ],
  UP: [
    { name: 'Varanasi', district: 'Varanasi', latitude: 25.3176, longitude: 82.9739, kind: 'inland' },
    { name: 'Agra', district: 'Agra', latitude: 27.1767, longitude: 78.0081, kind: 'inland' },
    { name: 'Prayagraj', district: 'Prayagraj', latitude: 25.4358, longitude: 81.8463, kind: 'inland' },
    { name: 'Kanpur', district: 'Kanpur Nagar', latitude: 26.4499, longitude: 80.3319, kind: 'inland' },
  ],
  UT: [
    { name: 'Haridwar', district: 'Haridwar', latitude: 29.9457, longitude: 78.1642, kind: 'inland' },
    { name: 'Nainital', district: 'Nainital', latitude: 29.3919, longitude: 79.4542, kind: 'inland' },
    { name: 'Rudrapur', district: 'Udham Singh Nagar', latitude: 28.9875, longitude: 79.4141, kind: 'inland' },
  ],
  WB: [
    { name: 'Darjeeling', district: 'Darjeeling', latitude: 27.041, longitude: 88.2663, kind: 'inland' },
    { name: 'Siliguri', district: 'Darjeeling', latitude: 26.7271, longitude: 88.3953, kind: 'inland' },
    { name: 'Asansol', district: 'Paschim Bardhaman', latitude: 23.6739, longitude: 86.9524, kind: 'inland' },
  ],
}

export const INDIAN_REGIONS: IndianRegion[] = [...COASTAL_STATES, ...INLAND_REGIONS].map((region) => ({
  ...region,
  nodes: [...region.nodes, ...(ADDITIONAL_WEATHER_POINTS[region.code] ?? [])],
}))
export const SHARED_WORKSPACE_ID = 'kala-chakra-shared'
export const SHARED_USER_ID = SHARED_WORKSPACE_ID

export function getState(code: string) {
  return INDIAN_REGIONS.find((state) => state.code === code)
}

export function getNode(stateCode: string, nodeName: string) {
  return getState(stateCode)?.nodes.find((node) => node.name === nodeName)
}

export function isCoastalRegion(code: string) {
  return COASTAL_STATES.some((state) => state.code === code)
}

export function isCoastalStation(stateCode: string, stationName: string) {
  return getNode(stateCode, stationName)?.kind === 'coastal'
}
