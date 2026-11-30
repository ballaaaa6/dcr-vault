import {photoIcon} from '../components/photo-icon.js';

export const photoHelp = {
  front: 'Upload the full card front.',
  back: 'Upload the full card back.',
  'back-top-left': 'Upload the back top left corner.',
  'back-top-right': 'Upload the back top right corner.',
  'back-bottom-left': 'Upload the back bottom left corner.',
  'back-bottom-right': 'Upload the back bottom right corner.'
};


export const photoUploadIcon = photoIcon;

export function emptyPhotoMarkup() {
  return `${photoUploadIcon()}<strong>Click to upload</strong><span>or drag and drop</span><small>JPG, PNG or WebP · up to 10 MB</small>`;
}

