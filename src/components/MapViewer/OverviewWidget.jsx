import React, { createRef } from 'react';
import { loadModules } from 'esri-loader';

var Map, MapView, Basemap, WebTileLayer, Graphic;

class OverviewWidget extends React.Component {
  /**
   * Creator of the Basemap widget class
   * @param {*} props
   */

  constructor(props) {
    super(props);
    //We create a reference to a DOM element to be mounted
    this.container = createRef();
    //Initially, we set the state of the component to
    //not be showing the basemap panel
    this.state = {
      showMapMenu: false,
      tooManyRequest: false,
      layerLoading: this.props.layerLoading,
    };
    this.mapViewer = this.props.mapViewer;
    this.map = this.props.map;
    this.view = this.props.view;
    this.urls = this.props.urls;
  }
  loader() {
    return loadModules([
      'esri/Map',
      'esri/views/MapView',
      'esri/Basemap',
      'esri/layers/WebTileLayer',
      'esri/Graphic',
    ]).then(([_Map, _MapView, _Basemap, _WebTileLayer, _Graphic]) => {
      [Map, MapView, Basemap, WebTileLayer, Graphic] = [
        _Map,
        _MapView,
        _Basemap,
        _WebTileLayer,
        _Graphic,
      ];
    });
  }

  dragElement(elmnt) {
    if (!elmnt) {
      return;
    }
    var pos1 = 0,
      pos2 = 0,
      pos3 = 0,
      pos4 = 0;
    let header = document.querySelector('.overview-title');
    const dragMouseDown = (e) => {
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = closeDragElement;
      document.onmousemove = elementDrag;
    };
    const elementDrag = (e) => {
      e.preventDefault();
      pos1 = pos3 - e.clientX;
      pos2 = pos4 - e.clientY;
      pos3 = e.clientX;
      pos4 = e.clientY;
      elmnt.style.top = elmnt.offsetTop - pos2 + 'px';
      elmnt.style.left = elmnt.offsetLeft - pos1 + 'px';
    };
    const closeDragElement = () => {
      document.onmouseup = null;
      document.onmousemove = null;
    };
    if (this.dragEventContext && this.dragEventContext.handleTarget) {
      this.dragEventContext.handleTarget.removeEventListener(
        'mousedown',
        this.dragEventContext.handleEvent,
      );
      this.dragEventContext = null;
    }
    if (header) {
      header.addEventListener('mousedown', dragMouseDown);
      this.dragEventContext = {
        handleTarget: header,
        handleEvent: dragMouseDown,
      };
    } else {
      elmnt.addEventListener('mousedown', dragMouseDown);
      this.dragEventContext = {
        handleTarget: elmnt,
        handleEvent: dragMouseDown,
      };
    }
  }

  async componentDidMount() {
    await this.loader();
    this.dragElement(document.querySelector('.overview-container'));

    this.positronCompositeBasemap = new Basemap({
      title: 'Positron composite',
      baseLayers: [
        new WebTileLayer({
          urlTemplate: this.urls.positronCompositeTemplate,
        }),
      ],
    });
    this.mapOverview = new Map({
      basemap: this.positronCompositeBasemap,
    });
    this.viewOverview = new MapView({
      container: 'overview-map-container',
      map: this.mapOverview,
    });
    this.viewOverview.ui.components = [];
    this.drawExtent();
    this.viewOverview.on(
      ['click', 'drag', 'double-click', 'mouse-wheel', 'hold'],
      (event) => {
        event.stopPropagation();
      },
    );
    this.view.on(
      ['click', 'drag', 'double-click', 'mouse-wheel', 'hold'],
      (event) => {
        if (event.type == 'mouse-wheel') {
          setTimeout(() => {
            let overviewContainer = document.querySelector(
              '.overview-container',
            );
            if (overviewContainer) {
              if (this.view.zoom > 5) {
                overviewContainer.style.display = 'block';
              } else {
                overviewContainer.style.display = 'none';
              }
            }
          }, 300);
        }
        setTimeout(() => {
          this.drawExtent();
        }, 200);
      },
    );
  }

  drawExtent() {
    this.viewOverview.graphics = [];
    let visibleAreaGraphic = new Graphic({
      geometry: null,
      symbol: {
        type: 'simple-fill',
        color: [120, 0, 0, 0.5],
        outline: null,
      },
    });
    this.viewOverview.graphics.add(visibleAreaGraphic);
    visibleAreaGraphic.geometry = this.view.extent;
  }

  closeOverview() {
    let overviewContainer = document.querySelector('.overview-container');
    if (overviewContainer) {
      overviewContainer.style.display = 'none';
    }
  }

  componentWillUnmount() {
    if (this.dragEventContext && this.dragEventContext.handleTarget) {
      this.dragEventContext.handleTarget.removeEventListener(
        'mousedown',
        this.dragEventContext.handleEvent,
      );
      this.dragEventContext = null;
    }
  }

  /**
   * This method renders the component
   * @returns jsx
   */
  render() {
    return (
      <>
        <div ref={this.container} />
        <div className="overview-container">
          <div className="overview-title">
            Overview
            <div
              className="esri-icon-close esri-interactive closeOverview"
              onClick={this.closeOverview.bind(this)}
              onKeyDown={this.closeOverview.bind(this)}
              tabIndex="0"
              role="button"
            ></div>
          </div>
          <div class="overview-map" id="overview-map-container"></div>
        </div>
      </>
    );
  }
}

export default OverviewWidget;
