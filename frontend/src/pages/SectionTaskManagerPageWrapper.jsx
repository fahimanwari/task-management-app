import React from 'react';
import { useParams } from 'react-router-dom';
import SectionTaskManagerPage from './SectionTaskManagerPage';

export default function SectionTaskManagerPageWrapper() {
  const { sectionId } = useParams();
  return <SectionTaskManagerPage key={sectionId} />;
} 