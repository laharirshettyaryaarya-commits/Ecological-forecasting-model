import { notFound } from 'next/navigation'
import DashboardDetailPage from '@/components/dashboard-detail-page'
import type { WorkspaceSection } from '@/components/kala-workspace'

const sections: Record<string, { section: WorkspaceSection; title: string; eyebrow: string; description: string }> = {
  'coastal-states': { section: 'regions', title: 'India state explorer', eyebrow: 'INDIA · STATE-LEVEL HAZARD RESEARCH', description: 'Explore all 28 states and 8 union territories. Import representative weather observations nationwide; tide forecasts remain limited to coastal regions with gauge data.' },
  'dataset-library': { section: 'data', title: 'Dataset library', eyebrow: 'INGEST · VALIDATE · CATALOG', description: 'Import long-run weather records and manage dated observations for your experiments.' },
  'jpl-positions': { section: 'ephemeris', title: 'JPL positions', eyebrow: 'POSITION SOURCE · NASA JPL HORIZONS', description: 'Fetch live Earth-centered planetary positions for a chosen NASA calendar date.' },
  'st-gnn-lab': { section: 'pipeline', title: 'ST-GNN lab', eyebrow: 'TRAIN · VALIDATE · ABLATE', description: 'Configure a spatio-temporal graph experiment and evaluate it on a chronological holdout.' },
  forecasts: { section: 'forecasts', title: 'Forecasts', eyebrow: 'OUT-OF-SAMPLE RESULTS · NOT AN ADVISORY', description: 'Review evaluated model output, uncertainty, and reproducible run history.' },
  'field-windows': { section: 'field-windows', title: 'Field windows', eyebrow: 'RULE-BASED FIELD SCREEN', description: 'Screen forecast dates against a rainfall threshold. This is a research aid, not agronomic advice.' },
}

export default async function WorkspaceSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section: slug } = await params
  const page = sections[slug]
  if (!page) notFound()
  return <DashboardDetailPage {...page}/>
}
