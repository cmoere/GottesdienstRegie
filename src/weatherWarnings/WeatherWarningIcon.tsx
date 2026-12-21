import type {PublicWeatherWarning} from '../../shared/weatherWarnings';
import {DwdWarningIcon} from './DwdWarningIcon';

/** Official-style DWD pictogram, framed in the colour of the DWD warning scale. */
export function WeatherWarningIcon({warning}:{warning:PublicWeatherWarning}){
 return <DwdWarningIcon className="weather-warning-icon" warning={warning}/>;
}
