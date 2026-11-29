export const photoHelp = {
  front: 'Upload the full card front.',
  back: 'Upload the full card back.',
  'back-top-left': 'Upload the back top left corner.',
  'back-top-right': 'Upload the back top right corner.',
  'back-bottom-left': 'Upload the back bottom left corner.',
  'back-bottom-right': 'Upload the back bottom right corner.'
};


export function photoUploadIcon() {
  return `<svg class="upload-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m4 17 5-5 3 3 3-3 5 5"></path></svg>`;
}

export function emptyPhotoMarkup() {
  return `${photoUploadIcon()}<strong>Click to upload</strong><span>or drag and drop</span><small>JPG, PNG or WebP · up to 10 MB</small>`;
}

