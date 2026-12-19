import type { Metadata } from 'next';
import { HOMEPAGE_FEATURED_CAP } from '@robot-jobs-board/snapshot';
import { PostAJobForm } from '@/components/post-a-job-form';

export const metadata: Metadata = {
  title: 'Post a robotics job',
  description:
    'Feature a robotics job on Robot Jobs Board for 30, 60, or 90 days. Candidates apply on your career page.',
};

export default function PostAJobPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-4xl font-semibold">Post a Featured job</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        From $149 — choose 30, 60, or 90 days near the top of the board (up to {HOMEPAGE_FEATURED_CAP}{' '}
        concurrent pins). Pay with Stripe — your listing goes live automatically.
      </p>
      <div className="mt-10">
        <PostAJobForm />
      </div>
    </div>
  );
}