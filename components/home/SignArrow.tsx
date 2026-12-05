/*
================================================================================
SIGN ARROW
================================================================================
The one icon of the road-sign world: a direction-sign arrow (thick shaft, wide
triangular head), drawn once and rotated for each direction. Signs use arrows,
not pictograms, so this replaces generic icon sets on the sign-styled surfaces.
================================================================================
*/

interface Props {
    // Degrees clockwise from straight ahead (up). 45 = exit to the upper right.
    rotate?: number;
    className?: string;
}

export default function SignArrow({ rotate = 0, className = 'h-8 w-8' }: Props) {
    return (
        <svg viewBox="0 0 40 40" aria-hidden className={className} style={{ transform: `rotate(${rotate}deg)` }}>
            <path d="M20 2 L36 20 H26 V38 H14 V20 H4 Z" fill="currentColor" />
        </svg>
    );
}
