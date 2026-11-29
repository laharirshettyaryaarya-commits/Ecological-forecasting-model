export type CoastalNode = { name: string; district: string; latitude: number; longitude: number; kind: 'coastal' | 'inland' }
export type CoastalState = { code: string; name: string; coast: string; nodes: CoastalNode[] }

export const COASTAL_STATES: CoastalState[] = [
  { code: 'GJ', name: 'Gujarat', coast: 'Arabian Sea', nodes: [{ name: 'Porbandar', district: 'Porbandar', latitude: 21.6417, longitude: 69.6293, kind: 'coastal' }, { name: 'Veraval', district: 'Gir Somnath', latitude: 20.9159, longitude: 70.3629, kind: 'coastal' }] },
  { code: 'MH', name: 'Maharashtra', coast: 'Arabian Sea', nodes: [{ name: 'Mumbai', district: 'Mumbai City', latitude: 19.076, longitude: 72.8777, kind: 'coastal' }, { name: 'Ratnagiri', district: 'Ratnagiri', latitude: 16.9902, longitude: 73.312, kind: 'coastal' } ] },
  { code: 'GA', name: 'Goa', coast: 'Arabian Sea', nodes: [{ name: 'Panaji', district: 'North Goa', latitude: 15.4909, longitude: 73.8278, kind: 'coastal' }, { name: 'Vasco da Gama', district: 'South Goa', latitude: 15.386, longitude: 73.844, kind: 'coastal' }] },
  { code: 'KA', name: 'Karnataka', coast: 'Arabian Sea', nodes: [{ name: 'Karwar', district: 'Uttara Kannada', latitude: 14.812, longitude: 74.124, kind: 'coastal' }, { name: 'Udupi', district: 'Udupi', latitude: 13.34, longitude: 74.742, kind: 'coastal' }, { name: 'Mangaluru', district: 'Dakshina Kannada', latitude: 12.9141, longitude: 74.856, kind: 'coastal' }, { name: 'Mysuru', district: 'Mysuru', latitude: 12.2958, longitude: 76.6394, kind: 'inland' }] },
  { code: 'KL', name: 'Kerala', coast: 'Arabian Sea', nodes: [{ name: 'Kozhikode', district: 'Kozhikode', latitude: 11.2588, longitude: 75.7804, kind: 'coastal' }, { name: 'Kochi', district: 'Ernakulam', latitude: 9.9312, longitude: 76.2673, kind: 'coastal' }, { name: 'Thiruvananthapuram', district: 'Thiruvananthapuram', latitude: 8.5241, longitude: 76.9366, kind: 'coastal' }] },
  { code: 'TN', name: 'Tamil Nadu', coast: 'Bay of Bengal / Indian Ocean', nodes: [{ name: 'Chennai', district: 'Chennai', latitude: 13.0827, longitude: 80.2707, kind: 'coastal' }, { name: 'Nagapattinam', district: 'Nagapattinam', latitude: 10.7672, longitude: 79.8449, kind: 'coastal' }, { name: 'Rameswaram', district: 'Ramanathapuram', latitude: 9.2881, longitude: 79.3129, kind: 'coastal' }] },
  { code: 'AP', name: 'Andhra Pradesh', coast: 'Bay of Bengal', nodes: [{ name: 'Visakhapatnam', district: 'Visakhapatnam', latitude: 17.6868, longitude: 83.2185, kind: 'coastal' }, { name: 'Kakinada', district: 'Kakinada', latitude: 16.9891, longitude: 82.2475, kind: 'coastal' }, { name: 'Nellore', district: 'SPSR Nellore', latitude: 14.4426, longitude: 79.9865, kind: 'coastal' }] },
  { code: 'OD', name: 'Odisha', coast: 'Bay of Bengal', nodes: [{ name: 'Puri', district: 'Puri', latitude: 19.8135, longitude: 85.8312, kind: 'coastal' }, { name: 'Paradip', district: 'Jagatsinghpur', latitude: 20.3167, longitude: 86.6167, kind: 'coastal' }] },
  { code: 'WB', name: 'West Bengal', coast: 'Bay of Bengal', nodes: [{ name: 'Digha', district: 'Purba Medinipur', latitude: 21.6266, longitude: 87.5074, kind: 'coastal' }, { name: 'Kolkata', district: 'Kolkata', latitude: 22.5726, longitude: 88.3639, kind: 'coastal' }] },
]

export const COASTAL_UTS = [
  { name: 'Andaman & Nicobar Islands', coast: 'Bay of Bengal', node: { name: 'Port Blair', district: 'South Andaman', latitude: 11.6234, longitude: 92.7265, kind: 'coastal' as const } },
  { name: 'Lakshadweep', coast: 'Arabian Sea', node: { name: 'Kavaratti', district: 'Lakshadweep', latitude: 10.5667, longitude: 72.6417, kind: 'coastal' as const } },
  { name: 'Puducherry', coast: 'Bay of Bengal', node: { name: 'Puducherry', district: 'Puducherry', latitude: 11.9416, longitude: 79.8083, kind: 'coastal' as const } },
]

export const SHARED_WORKSPACE_ID = 'kala-chakra-shared'
export const SHARED_USER_ID = SHARED_WORKSPACE_ID

export function getState(code: string) {
  return COASTAL_STATES.find((state) => state.code === code)
}

export function getNode(stateCode: string, nodeName: string) {
  return getState(stateCode)?.nodes.find((node) => node.name === nodeName)
}
