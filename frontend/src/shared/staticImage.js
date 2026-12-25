import images from '../../static-images.json'

export default function staticImage(path) {
  return images[path]
}
