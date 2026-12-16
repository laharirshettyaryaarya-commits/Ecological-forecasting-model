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

export const INDIAN_REGIONS: IndianRegion[] = [...COASTAL_STATES, ...INLAND_REGIONS]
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
